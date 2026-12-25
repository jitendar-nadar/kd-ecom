"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearAdminSession,
  isAdmin,
  passwordMatches,
  setAdminSession,
} from "@/lib/auth";
import {
  getProduct,
  readProducts,
  writeProducts,
  type Product,
} from "@/lib/products";
import { categories, type Category } from "@/lib/shop";

export type ActionState = {
  error?: string;
};

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function refreshShop(id?: string) {
  revalidatePath("/");
  revalidatePath("/admin");
  if (id) {
    revalidatePath(`/products/${id}`);
    revalidatePath(`/admin/products/${id}`);
  }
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

function parseCategory(value: string): Category {
  return (categories as readonly string[]).includes(value)
    ? (value as Category)
    : "Other";
}

async function saveImage(file: File, id: string) {
  const extension = allowedTypes[file.type];
  if (!extension) {
    throw new Error("Use a JPG, PNG, or WebP photograph.");
  }
  if (file.size > 4.5 * 1024 * 1024) {
    throw new Error("Keep the photograph under 4.5 MB.");
  }

  const uploads = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploads, { recursive: true });
  const filename = `${id}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploads, filename), buffer);
  return `/uploads/${filename}`;
}

async function removeImage(image: string | null) {
  if (!image?.startsWith("/uploads/")) return;
  const file = path.join(process.cwd(), "public", image);
  try {
    await unlink(file);
  } catch {
    // The listing can still be removed if the file is already gone.
  }
}

function readProductFields(formData: FormData) {
  const name = asString(formData.get("name"));
  const brand = asString(formData.get("brand"));
  const description = asString(formData.get("description"));
  const category = parseCategory(asString(formData.get("category")));
  const size = asString(formData.get("size"));
  const price = parsePrice(asString(formData.get("price")));
  const listed = formData.get("listed") === "on";

  if (brand.length < 2) return { error: "Add the brand name." };
  if (name.length < 2) return { error: "Add a product name." };
  if (price === null) return { error: "Add a sale price." };

  return {
    name,
    brand,
    description,
    category,
    size,
    price,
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

  const products = await readProducts();
  products.unshift(product);
  await writeProducts(products);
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
      await removeImage(existing.image);
      image = await saveImage(imageFile, id);
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save the photograph." };
  }

  const products = await readProducts();
  const next = products.map((product) =>
    product.id === id
      ? {
          ...product,
          ...fields,
          image,
          updatedAt: new Date().toISOString(),
        }
      : product,
  );
  await writeProducts(next);
  refreshShop(id);
  redirect("/admin");
}

export async function toggleListedAction(formData: FormData) {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const products = await readProducts();
  const next = products.map((product) =>
    product.id === id
      ? { ...product, listed: !product.listed, updatedAt: new Date().toISOString() }
      : product,
  );
  await writeProducts(next);
  refreshShop(id);
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = asString(formData.get("id"));
  const products = await readProducts();
  const existing = products.find((product) => product.id === id);
  if (!existing) return;
  await removeImage(existing.image);
  await writeProducts(products.filter((product) => product.id !== id));
  refreshShop(id);
  redirect("/admin");
}
