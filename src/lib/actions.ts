"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearAdminSession,
  isAdmin,
  passwordMatches,
  setAdminSession,
} from "@/lib/auth";
import { deleteProductImage, saveProductImage } from "@/lib/images";
import {
  deleteProduct,
  getProduct,
  insertProduct,
  replaceProduct,
  type Product,
} from "@/lib/products";
import { isOrderStatus, updateOrderStatus } from "@/lib/orders";
import { categories, type Category } from "@/lib/shop";

export type ActionState = {
  error?: string;
};

function refreshShop(id?: string) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  if (id) {
    revalidatePath(`/products/${id}`);
    revalidatePath(`/admin/products/${id}`);
  }
}

function refreshOrders(id?: string) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  if (id) revalidatePath(`/admin/orders/${id}`);
}

async function requireAdmin() {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }
}

function asString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function parsePrice(value: string) {
  if (!value) return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount);
}

function parseStock(value: string) {
  if (!value) return 0;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount);
}

function parseShadeLines(value: string, fallbackStock: number) {
  const shades: string[] = [];
  const shadeStock: Record<string, number> = {};

  for (const line of value.split(/\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(.*?)\s*:\s*(\d+)\s*$/);
    const name = (match?.[1] ?? trimmed).trim();
    if (!name || shades.includes(name)) continue;
    const quantity = match ? Number(match[2]) : fallbackStock;
    shades.push(name);
    shadeStock[name] = Number.isFinite(quantity) && quantity >= 0 ? Math.round(quantity) : 0;
  }

  return { shades, shadeStock };
}

function parseCategory(value: string): Category {
  return (categories as readonly string[]).includes(value)
    ? (value as Category)
    : "Other";
}

async function saveImage(file: File, id: string) {
  return saveProductImage(id, file);
}

async function removeImage(id: string) {
  await deleteProductImage(id);
}

function readProductFields(formData: FormData) {
  const name = asString(formData.get("name"));
  const brand = asString(formData.get("brand"));
  const description = asString(formData.get("description"));
  const category = parseCategory(asString(formData.get("category")));
  const size = asString(formData.get("size"));
  const price = parsePrice(asString(formData.get("price")));
  const stock = parseStock(asString(formData.get("stock")));
  const listed = formData.get("listed") === "on";

  if (brand.length < 2) return { error: "Add the brand name." };
  if (name.length < 2) return { error: "Add a product name." };
  if (price === null) return { error: "Add a sale price." };
  if (stock === null) return { error: "Add a stock quantity of 0 or more." };

  const parsedShades = parseShadeLines(asString(formData.get("shades")), stock);
  const shadeStock = parsedShades.shadeStock;
  const nextStock =
    parsedShades.shades.length > 0
      ? Object.values(shadeStock).reduce((sum, quantity) => sum + quantity, 0)
      : stock;

  return {
    name,
    brand,
    description,
    category,
    size,
    price,
    stock: nextStock,
    shades: parsedShades.shades,
    shadeStock,
    listed,
  };
}

export async function loginAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = asString(formData.get("password"));
  if (!process.env.ADMIN_PASSWORD) {
    return { error: "Set ADMIN_PASSWORD in .env.local before signing in." };
  }
  if (!passwordMatches(password)) {
    return { error: "That password is not correct." };
  }
  await setAdminSession();
  redirect("/admin");
}

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function createProductAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const fields = readProductFields(formData);
  if ("error" in fields) return fields;

  const id = crypto.randomUUID();
  const imageFile = formData.get("image");
  let image: string | null = null;

  try {
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveImage(imageFile, id);
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save the photograph." };
  }

  const now = new Date().toISOString();
  const product: Product = {
    id,
    ...fields,
    image,
    createdAt: now,
    updatedAt: now,
  };

  await insertProduct(product);
  refreshShop(id);
  redirect("/admin");
}

export async function updateProductAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const existing = await getProduct(id);
  if (!existing) return { error: "That product is no longer in the shop." };

  const fields = readProductFields(formData);
  if ("error" in fields) return fields;

  let image = existing.image;
  const imageFile = formData.get("image");

  try {
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveImage(imageFile, id);
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save the photograph." };
  }

  await replaceProduct({
    ...existing,
    ...fields,
    image,
    updatedAt: new Date().toISOString(),
  });
  refreshShop(id);
  redirect("/admin");
}

export async function toggleListedAction(formData: FormData) {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const existing = await getProduct(id);
  if (!existing) return;
  await replaceProduct({
    ...existing,
    listed: !existing.listed,
    updatedAt: new Date().toISOString(),
  });
  refreshShop(id);
}

export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const status = asString(formData.get("status"));
  if (!id || !isOrderStatus(status)) return;
  const result = await updateOrderStatus(id, status);
  refreshOrders(id);
  if ("error" in result && result.error) {
    redirect(`/admin/orders/${id}?error=${encodeURIComponent(result.error)}`);
  }
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const existing = await getProduct(id);
  if (!existing) return;
  await removeImage(id);
  await deleteProduct(id);
  refreshShop(id);
  redirect("/admin");
}
