import type { Category } from "@/lib/shop";
import { getDb } from "@/lib/mongodb";
import { shadeQuantity, shadeStockLabel } from "@/lib/stock";

export { shadeQuantity, shadeStockLabel };

export type Product = {
  id: string;
  name: string;
  brand: string;
  description: string;
  category: Category;
  size: string;
  price: number;
  stock: number;
  shades: string[];
  shadeStock: Record<string, number>;
  image: string | null;
  listed: boolean;
  createdAt: string;
  updatedAt: string;
};

export const DEFAULT_STOCK = 8;

export function normalizeStock(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0) return DEFAULT_STOCK;
  return Math.round(amount);
}

export function normalizeShades(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value
        .map((item) => String(item).trim())
        .filter(Boolean),
    ),
  ];
}

export function normalizeShadeStock(
  shades: string[],
  value: unknown,
  fallbackStock: number,
) {
  const source =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const split = shades.length > 0 ? Math.floor(fallbackStock / shades.length) : 0;
  const shadeStock: Record<string, number> = {};

  shades.forEach((shade, index) => {
    if (shade in source) {
      shadeStock[shade] = normalizeStock(source[shade] ?? 0);
      return;
    }
    const extra = index === 0 ? fallbackStock - split * shades.length : 0;
    shadeStock[shade] = Math.max(0, split + extra);
  });

  return shadeStock;
}

export function totalShadeStock(shadeStock: Record<string, number>) {
  return Object.values(shadeStock).reduce((sum, quantity) => sum + quantity, 0);
}

export function normalizeProduct(raw: Partial<Product> & Pick<Product, "id">): Product {
  const shades = normalizeShades(raw.shades);
  const fallbackStock = raw.stock === undefined ? DEFAULT_STOCK : normalizeStock(raw.stock);
  const shadeStock = normalizeShadeStock(shades, raw.shadeStock, fallbackStock);
  const stock = shades.length > 0 ? totalShadeStock(shadeStock) : fallbackStock;

  return {
    id: raw.id,
    name: raw.name ?? "",
    brand: raw.brand ?? "",
    description: raw.description ?? "",
    category: (raw.category ?? "Other") as Category,
    size: raw.size ?? "",
    price: typeof raw.price === "number" ? raw.price : 0,
    stock,
    shades,
    shadeStock,
    image: raw.image ?? null,
    listed: raw.listed ?? true,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export function isInStock(product: Pick<Product, "stock">) {
  return product.stock > 0;
}

export function stockLabel(product: Pick<Product, "stock">) {
  if (product.stock <= 0) return "Sold out";
  if (product.stock <= 3) return `Only ${product.stock} left`;
  return `In stock · ${product.stock}`;
}

function fromDoc(doc: Partial<Product> & Pick<Product, "id">) {
  return normalizeProduct(doc);
}

export async function readProducts(): Promise<Product[]> {
  const db = await getDb();
  const docs = await db
    .collection<Product>("products")
    .find({})
    .sort({ updatedAt: -1 })
    .toArray();
  return docs.map((product) => fromDoc(product));
}

export async function insertProduct(product: Product) {
  const db = await getDb();
  await db.collection<Product>("products").insertOne(normalizeProduct(product));
}

export async function replaceProduct(product: Product) {
  const db = await getDb();
  await db.collection<Product>("products").replaceOne({ id: product.id }, normalizeProduct(product));
}

export async function deleteProduct(id: string) {
  const db = await getDb();
  await db.collection<Product>("products").deleteOne({ id });
}

export async function getProduct(id: string) {
  const db = await getDb();
  const product = await db.collection<Product>("products").findOne({ id });
  return product ? fromDoc(product) : null;
}

export async function getListedProducts() {
  const db = await getDb();
  const docs = await db
    .collection<Product>("products")
    .find({ listed: true })
    .sort({ updatedAt: -1 })
    .toArray();
  return docs.map((product) => fromDoc(product));
}

export async function changeProductStock(
  id: string,
  shade: string,
  quantity: number,
  direction: 1 | -1,
) {
  const product = await getProduct(id);
  if (!product) return false;

  const db = await getDb();
  const amount = direction * quantity;
  const updatedAt = new Date().toISOString();

  if (product.shades.length === 0) {
    const filter =
      direction < 0 ? { id, stock: { $gte: quantity } } : { id };
    const result = await db.collection<Product>("products").updateOne(filter, {
      $inc: { stock: amount },
      $set: { updatedAt },
    });
    return result.modifiedCount === 1;
  }

  if (!shade || !product.shades.includes(shade)) return false;
  const shadeField = `shadeStock.${shade}`;
  const filter =
    direction < 0 ? { id, [shadeField]: { $gte: quantity } } : { id };
  const result = await db.collection<Product>("products").updateOne(filter, {
    $inc: { [shadeField]: amount, stock: amount },
    $set: { updatedAt },
  });
  return result.modifiedCount === 1;
}
