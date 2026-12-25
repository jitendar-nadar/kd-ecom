import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Category } from "@/lib/shop";

export type Product = {
  id: string;
  name: string;
  brand: string;
  description: string;
  category: Category;
  size: string;
  price: number;
  image: string | null;
  listed: boolean;
  createdAt: string;
  updatedAt: string;
};

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "products.json");

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(dataFile, "utf8");
  } catch {
    await writeFile(dataFile, "[]\n", "utf8");
  }
}

export async function readProducts(): Promise<Product[]> {
  await ensureStore();
  const raw = await readFile(dataFile, "utf8");
  const parsed = JSON.parse(raw) as Product[];
  return parsed.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function writeProducts(products: Product[]) {
  await ensureStore();
  const tempFile = `${dataFile}.${process.pid}.tmp`;
  await writeFile(tempFile, `${JSON.stringify(products, null, 2)}\n`, "utf8");
  await rename(tempFile, dataFile);
}

export async function getProduct(id: string) {
  const products = await readProducts();
  return products.find((product) => product.id === id) ?? null;
}

export async function getListedProducts() {
  const products = await readProducts();
  return products.filter((product) => product.listed);
}
