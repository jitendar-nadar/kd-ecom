import { readFile } from "node:fs/promises";
import path from "node:path";
import { Binary, type Db } from "mongodb";
import { getDb } from "@/lib/mongodb";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const extensionTypes: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

type ImageDoc = {
  _id: string;
  contentType: string;
  data: Binary;
  updatedAt: string;
};

export function productImagePath(id: string) {
  return `/api/images/${id}`;
}

export async function saveProductImage(id: string, file: File) {
  const extension = allowedTypes[file.type];
  if (!extension) {
    throw new Error("Use a JPG, PNG, or WebP photograph.");
  }
  if (file.size > 4.5 * 1024 * 1024) {
    throw new Error("Keep the photograph under 4.5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeProductImage(id, file.type, buffer);
  return productImagePath(id);
}

export async function writeProductImage(
  id: string,
  contentType: string,
  buffer: Buffer,
  db?: Db,
) {
  const database = db ?? (await getDb());
  await database.collection<ImageDoc>("product_images").replaceOne(
    { _id: id },
    {
      contentType,
      data: new Binary(buffer),
      updatedAt: new Date().toISOString(),
    },
    { upsert: true },
  );
}

export async function deleteProductImage(id: string) {
  const db = await getDb();
  await db.collection<ImageDoc>("product_images").deleteOne({ _id: id });
}

export async function readProductImage(id: string) {
  const db = await getDb();
  const stored = await db.collection<ImageDoc>("product_images").findOne({ _id: id });
  if (stored?.data) {
    return {
      contentType: stored.contentType || "image/jpeg",
      buffer: Buffer.from(stored.data.buffer),
    };
  }

  return readLocalUpload(id);
}

async function readLocalUpload(id: string) {
  for (const extension of ["jpg", "jpeg", "png", "webp"]) {
    try {
      const buffer = await readFile(
        path.join(process.cwd(), "public", "uploads", `${id}.${extension}`),
      );
      return {
        contentType: extensionTypes[extension] ?? "image/jpeg",
        buffer,
      };
    } catch {
      // Try the next photograph extension.
    }
  }
  return null;
}

export async function importLocalUpload(
  id: string,
  imagePath: string | null,
  db?: Db,
) {
  if (!imagePath) return null;

  const filename = imagePath.startsWith("/uploads/")
    ? imagePath.slice("/uploads/".length)
    : `${id}.jpg`;
  const extension = filename.split(".").pop()?.toLowerCase() ?? "jpg";

  try {
    const buffer = await readFile(path.join(process.cwd(), "public", "uploads", filename));
    await writeProductImage(id, extensionTypes[extension] ?? "image/jpeg", buffer, db);
    return productImagePath(id);
  } catch {
    return imagePath.startsWith("/uploads/") ? productImagePath(id) : imagePath;
  }
}
