export type SavedOrderRef = {
  number: string;
  phone: string;
  createdAt: string;
};

const STORAGE_KEY = "kavera.orders";

export function readSavedOrders(): SavedOrderRef[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedOrderRef[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item?.number && item?.phone);
  } catch {
    return [];
  }
}

export function rememberOrder(order: SavedOrderRef) {
  const current = readSavedOrders();
  const next = [order, ...current.filter((item) => item.number !== order.number)].slice(
    0,
    30,
  );
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
