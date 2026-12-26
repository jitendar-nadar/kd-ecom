"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  BAG_STORAGE_KEY,
  bagCount,
  bagItemKey,
  readStoredBag,
  writeStoredBag,
  type BagItem,
} from "@/lib/bag";

type AddBagInput = Omit<BagItem, "quantity"> & { quantity?: number };

type BagContextValue = {
  items: BagItem[];
  count: number;
  ready: boolean;
  addItem: (item: AddBagInput) => { ok: boolean; message?: string };
  setQuantity: (id: string, shade: string, quantity: number) => void;
  removeItem: (id: string, shade: string) => void;
  replaceItems: (items: BagItem[]) => void;
  clearBag: () => void;
};

const BagContext = createContext<BagContextValue | null>(null);
const BAG_EVENT = "kavera-bag-change";

let cachedRaw = "";
let cachedItems: BagItem[] = [];
const emptyItems: BagItem[] = [];

function emitBagChange() {
  window.dispatchEvent(new Event(BAG_EVENT));
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(BAG_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(BAG_EVENT, onStoreChange);
  };
}

function getSnapshot() {
  const raw = window.localStorage.getItem(BAG_STORAGE_KEY) ?? "[]";
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = readStoredBag();
  }
  return cachedItems;
}

function getServerSnapshot() {
  return emptyItems;
}

function persist(next: BagItem[]) {
  writeStoredBag(next);
  cachedRaw = JSON.stringify(next);
  cachedItems = next;
  emitBagChange();
}

export function BagProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const addItem = useCallback((input: AddBagInput) => {
    const current = getSnapshot();
    const quantity = Math.max(1, Math.round(input.quantity ?? 1));
    if (input.stock <= 0) {
      return { ok: false, message: "This product is sold out." };
    }
    if (input.shades.length > 0 && !input.shade) {
      return { ok: false, message: "Choose a shade before adding this product." };
    }

    const key = bagItemKey(input.id, input.shade);
    const existing = current.find((item) => bagItemKey(item.id, item.shade) === key);
    const nextQuantity = (existing?.quantity ?? 0) + quantity;
    if (nextQuantity > input.stock) {
      return {
        ok: false,
        message:
          input.stock === 1
            ? "Only 1 left in stock."
            : `Only ${input.stock} left in stock.`,
      };
    }

    const nextItem: BagItem = {
      id: input.id,
      brand: input.brand,
      name: input.name,
      price: input.price,
      quantity: nextQuantity,
      shade: input.shade,
      image: input.image,
      stock: input.stock,
      shades: input.shades,
      shadeStock: input.shadeStock ?? {},
    };

    persist(
      existing
        ? current.map((item) =>
            bagItemKey(item.id, item.shade) === key ? nextItem : item,
          )
        : [...current, nextItem],
    );
    return { ok: true };
  }, []);

  const setQuantity = useCallback((id: string, shade: string, quantity: number) => {
    const key = bagItemKey(id, shade);
    const nextQuantity = Math.round(quantity);
    persist(
      getSnapshot()
        .map((item) =>
          bagItemKey(item.id, item.shade) === key
            ? { ...item, quantity: Math.min(nextQuantity, Math.max(1, item.stock)) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((id: string, shade: string) => {
    persist(
      getSnapshot().filter(
        (item) => bagItemKey(item.id, item.shade) !== bagItemKey(id, shade),
      ),
    );
  }, []);

  const replaceItems = useCallback((next: BagItem[]) => {
    persist(next);
  }, []);

  const clearBag = useCallback(() => {
    persist([]);
  }, []);

  const value = useMemo(
    () => ({
      items,
      count: bagCount(items),
      ready,
      addItem,
      setQuantity,
      removeItem,
      replaceItems,
      clearBag,
    }),
    [items, ready, addItem, setQuantity, removeItem, replaceItems, clearBag],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const value = useContext(BagContext);
  if (!value) {
    throw new Error("useBag must be used within BagProvider.");
  }
  return value;
}
