import { isValidIndianMobile, normalizePhone } from "@/lib/bag";
import { checkBagItems, type CheckItemInput } from "@/lib/bag-check";
import { getDb } from "@/lib/mongodb";
import {
  changeProductStock,
  getProduct,
  shadeQuantity,
} from "@/lib/products";
import { deliveryFeeFor, orderTotal } from "@/lib/shop";

export const orderStatuses = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "returned",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export type OrderItem = {
  id: string;
  brand: string;
  name: string;
  shade: string;
  quantity: number;
  price: number;
  image: string | null;
};

export type OrderCustomer = {
  name: string;
  phone: string;
  fulfillment: "pickup" | "delivery";
  note: string;
};

export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  customer: OrderCustomer;
  items: OrderItem[];
  itemsTotal: number;
  deliveryFee: number;
  total: number;
  stockDeducted: boolean;
  createdAt: string;
  updatedAt: string;
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (orderStatuses as readonly string[]).includes(value);
}

export function orderStatusLabel(status: OrderStatus) {
  if (status === "pending") return "Pending";
  if (status === "confirmed") return "Confirmed";
  if (status === "completed") return "Completed";
  if (status === "cancelled") return "Cancelled";
  return "Returned";
}

export function formatOrderDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export async function readOrders(): Promise<Order[]> {
  const db = await getDb();
  return db.collection<Order>("orders").find({}).sort({ createdAt: -1 }).toArray();
}

export async function getOrder(id: string) {
  const db = await getDb();
  return db.collection<Order>("orders").findOne({ id });
}

async function nextOrderNumber() {
  const db = await getDb();
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .replaceAll("-", "");
  const prefix = `KAV-${day}-`;
  const count = await db.collection<Order>("orders").countDocuments({
    number: { $regex: `^${prefix}` },
  });
  return `${prefix}${String(count + 1).padStart(3, "0")}`;
}

function parseCustomer(raw: unknown): OrderCustomer | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Add the customer details." };
  const value = raw as Partial<OrderCustomer>;
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const phone = normalizePhone(typeof value.phone === "string" ? value.phone : "");
  const fulfillment = value.fulfillment === "delivery" ? "delivery" : "pickup";
  const note = typeof value.note === "string" ? value.note.trim() : "";

  if (name.length < 2) return { error: "Add the customer name." };
  if (!phone || !isValidIndianMobile(phone)) {
    return { error: "Add a valid 10-digit Indian mobile number." };
  }
  if (fulfillment === "delivery" && note.length < 6) {
    return { error: "Add the delivery address in Valliyur." };
  }

  return { name, phone, fulfillment, note };
}

async function applyStockChange(items: OrderItem[], direction: 1 | -1) {
  const applied: OrderItem[] = [];

  for (const item of items) {
    const ok = await changeProductStock(item.id, item.shade, item.quantity, direction);
    if (!ok) {
      if (direction < 0) await applyStockChange(applied, 1);
      return false;
    }
    applied.push(item);
  }

  return true;
}

export async function createOrder(input: {
  items: CheckItemInput[];
  customer: unknown;
  request: Request;
}) {
  const customer = parseCustomer(input.customer);
  if ("error" in customer) return { ok: false as const, error: customer.error, status: 400 };

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false as const, error: "Add products to the bag before sending the order.", status: 400 };
  }

  const checked = await checkBagItems(input.items, input.request);
  if (!checked.ok) {
    return {
      ok: false as const,
      error: checked.blocking
        ? "The bag changed. Review the items before sending."
        : "Some prices changed. Review the updated total, then send the order.",
      status: 409,
      check: checked,
    };
  }

  const orderItems: OrderItem[] = [];

  for (const line of checked.items) {
    const product = await getProduct(line.id);
    if (!product) {
      return { ok: false as const, error: "A product in the bag is no longer available.", status: 409 };
    }
    const available = shadeQuantity(product, line.shade);
    if (available < line.quantity) {
      return {
        ok: false as const,
        error: "Stock changed while the order was being saved. Check the bag again.",
        status: 409,
      };
    }
    orderItems.push({
      id: product.id,
      brand: product.brand,
      name: product.name,
      shade: line.shade,
      quantity: line.quantity,
      price: product.price,
      image: product.image,
    });
  }

  const itemsTotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = deliveryFeeFor(customer.fulfillment);
  const now = new Date().toISOString();
  const db = await getDb();

  const stockOk = await applyStockChange(orderItems, -1);
  if (!stockOk) {
    return {
      ok: false as const,
      error: "Stock changed while the order was being saved. Check the bag again.",
      status: 409,
    };
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const order: Order = {
      id: crypto.randomUUID(),
      number: await nextOrderNumber(),
      status: "pending",
      customer,
      items: orderItems,
      itemsTotal,
      deliveryFee,
      total: orderTotal(itemsTotal, customer.fulfillment),
      stockDeducted: true,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await db.collection<Order>("orders").insertOne(order);
      return { ok: true as const, order };
    } catch (error) {
      const duplicate =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000;
      if (!duplicate || attempt === 4) {
        await applyStockChange(orderItems, 1);
        throw error;
      }
    }
  }

  await applyStockChange(orderItems, 1);
  return { ok: false as const, error: "Could not save the order. Try again.", status: 500 };
}

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "returned"],
  completed: ["returned"],
  cancelled: [],
  returned: [],
};

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const existing = await getOrder(id);
  if (!existing) return { error: "That order is no longer in the list." };
  if (!allowedTransitions[existing.status].includes(status)) {
    return { error: "That status change is not allowed for this order." };
  }

  const shouldRestock =
    existing.stockDeducted && (status === "cancelled" || status === "returned");
  const nextOrder: Order = {
    ...existing,
    status,
    stockDeducted: shouldRestock ? false : existing.stockDeducted,
    updatedAt: new Date().toISOString(),
  };

  if (shouldRestock) {
    await applyStockChange(existing.items, 1);
  }

  const db = await getDb();
  await db.collection<Order>("orders").replaceOne({ id }, nextOrder);
  return { order: nextOrder };
}
