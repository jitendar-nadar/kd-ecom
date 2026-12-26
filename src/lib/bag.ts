export type BagItem = {
  id: string;
  brand: string;
  name: string;
  price: number;
  quantity: number;
  shade: string;
  image: string | null;
  stock: number;
  shades: string[];
  shadeStock: Record<string, number>;
};

export type CustomerDetails = {
  name: string;
  phone: string;
  fulfillment: "pickup" | "delivery";
  note: string;
};

export type BagIssue = {
  id: string;
  shade: string;
  code: string;
  message: string;
};

export const BAG_STORAGE_KEY = "kavera-bag";

export function bagItemKey(id: string, shade: string) {
  return `${id}::${shade}`;
}

export function bagCount(items: BagItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function bagTotal(items: BagItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  return null;
}

export function isValidIndianMobile(phone: string) {
  return /^[6-9]\d{9}$/.test(phone);
}

export function readStoredBag(): BagItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBagItem).map((item) => ({
      ...item,
      shadeStock: item.shadeStock ?? {},
    }));
  } catch {
    return [];
  }
}

export function writeStoredBag(items: BagItem[]) {
  window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
}

function isBagItem(value: unknown): value is BagItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<BagItem>;
  return (
    typeof item.id === "string" &&
    typeof item.brand === "string" &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    typeof item.quantity === "number" &&
    item.quantity > 0 &&
    typeof item.shade === "string" &&
    (item.image === null || typeof item.image === "string") &&
    typeof item.stock === "number" &&
    Array.isArray(item.shades) &&
    (item.shadeStock === undefined ||
      (typeof item.shadeStock === "object" && item.shadeStock !== null))
  );
}
