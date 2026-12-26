import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  kaveraMongo?: Promise<MongoClient>;
  kaveraMongoReady?: Promise<void>;
};

export function mongoUri() {
  return (
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGOURI ||
    ""
  ).trim();
}

function databaseName(uri: string) {
  if (process.env.MONGODB_DB?.trim()) return process.env.MONGODB_DB.trim();

  try {
    const normalized = uri.replace(/^mongodb\+srv:\/\//, "https://").replace(/^mongodb:\/\//, "https://");
    const name = new URL(normalized).pathname.replace(/^\//, "").split("/")[0];
    return name || "kavera";
  } catch {
    return "kavera";
  }
}

async function connectClient() {
  const uri = mongoUri();
  if (!uri) {
    throw new Error(
      "Set MONGODB_URI in .env.local for local use, or in the Vercel environment variables for the live shop.",
    );
  }

  if (!globalForMongo.kaveraMongo) {
    const client = new MongoClient(uri);
    globalForMongo.kaveraMongo = client.connect();
  }

  return globalForMongo.kaveraMongo;
}

export async function getDb(): Promise<Db> {
  const client = await connectClient();
  const db = client.db(databaseName(mongoUri()));

  if (!globalForMongo.kaveraMongoReady) {
    globalForMongo.kaveraMongoReady = prepareDatabase(db);
  }
  await globalForMongo.kaveraMongoReady;

  return db;
}

async function prepareDatabase(db: Db) {
  await Promise.all([
    db.collection("products").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ number: 1 }, { unique: true }),
    db.collection("orders").createIndex({ createdAt: -1 }),
  ]);

  const { seedFromLocalFiles } = await import("@/lib/seed");
  await seedFromLocalFiles(db);
}
