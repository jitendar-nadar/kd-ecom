import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Db } from "mongodb";
import { importLocalUpload, productImagePath } from "@/lib/images";
import type { Order } from "@/lib/orders";
import { normalizeProduct, type Product } from "@/lib/products";

async function readJsonFile<T>(filename: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(path.join(process.cwd(), "data", filename), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function seedFromLocalFiles(db: Db) {
  const products = db.collection<Product>("products");
  const orders = db.collection<Order>("orders");

  if ((await products.countDocuments()) === 0) {
    const rawProducts = await readJsonFile<Array<Partial<Product> & Pick<Product, "id">>>(
      "products.json",
      [],
    );
    const nextProducts: Product[] = [];

    for (const raw of rawProducts) {
      const product = normalizeProduct(raw);
      const image = product.image
        ? ((await importLocalUpload(product.id, product.image, db)) ?? productImagePath(product.id))
        : null;
      nextProducts.push({ ...product, image });
    }

    if (nextProducts.length > 0) {
      try {
        await products.insertMany(nextProducts, { ordered: false });
      } catch {
        // Another request may have seeded the same catalog.
      }
    }
  }

  if ((await orders.countDocuments()) === 0) {
    const rawOrders = await readJsonFile<Order[]>("orders.json", []);
    const nextOrders = rawOrders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        image: item.image ? productImagePath(item.id) : null,
      })),
    }));

    if (nextOrders.length > 0) {
      try {
        await orders.insertMany(nextOrders, { ordered: false });
      } catch {
        // Another request may have seeded the same orders.
      }
    }
  }
}
