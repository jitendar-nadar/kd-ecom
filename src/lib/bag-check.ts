import { getProduct, shadeQuantity } from "@/lib/products";
import { publicProduct, requestOrigin } from "@/lib/public-api";
import { formatPrice } from "@/lib/shop";

export type CheckItemInput = {
  id?: unknown;
  quantity?: unknown;
  shade?: unknown;
  price?: unknown;
};

export type BagCheckIssue = {
  id: string;
  shade: string;
  code: string;
  message: string;
};

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asQuantity(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 1) return null;
  return Math.round(amount);
}

function asPrice(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount);
}

export async function checkBagItems(rawItems: CheckItemInput[], request: Request) {
  const origin = requestOrigin(request);
  const issues: BagCheckIssue[] = [];
  const items = [];
  const requestedByLine = new Map<string, number>();

  for (const raw of rawItems) {
    const id = asString(raw.id);
    const shade = asString(raw.shade);
    const quantity = asQuantity(raw.quantity);
    if (!id || quantity === null) continue;
    const key = `${id}::${shade}`;
    requestedByLine.set(key, (requestedByLine.get(key) ?? 0) + quantity);
  }

  for (const raw of rawItems) {
    const id = asString(raw.id);
    const shade = asString(raw.shade);
    const quantity = asQuantity(raw.quantity);
    const previousPrice = asPrice(raw.price);

    if (!id || quantity === null) {
      issues.push({
        id,
        shade,
        code: "invalid",
        message: "One bag item is missing a product or quantity.",
      });
      continue;
    }

    const product = await getProduct(id);
    if (!product || !product.listed) {
      issues.push({
        id,
        shade,
        code: "unavailable",
        message: "This product is no longer listed in the shop.",
      });
      continue;
    }

    const current = publicProduct(product, origin);
    const title = `${product.brand} ${product.name}`.trim();
    const requested = requestedByLine.get(`${id}::${shade}`) ?? quantity;
    const available = shadeQuantity(product, shade);

    if (product.shades.length > 0 && !shade) {
      issues.push({
        id,
        shade,
        code: "shade_required",
        message: `Choose a shade for ${title}.`,
      });
    } else if (shade && product.shades.length > 0 && !product.shades.includes(shade)) {
      issues.push({
        id,
        shade,
        code: "shade_unavailable",
        message: `${shade} is no longer available for ${title}.`,
      });
    } else if (available <= 0) {
      issues.push({
        id,
        shade,
        code: "sold_out",
        message: shade ? `${title} in ${shade} is sold out.` : `${title} is sold out.`,
      });
    } else if (requested > available) {
      issues.push({
        id,
        shade,
        code: "insufficient_stock",
        message: shade
          ? `${title} in ${shade} has only ${available} left.`
          : `${title} has only ${available} left.`,
      });
    }

    if (previousPrice !== null && previousPrice !== product.price) {
      issues.push({
        id,
        shade,
        code: "price_changed",
        message: `${title} is now ${formatPrice(product.price)} instead of ${formatPrice(previousPrice)}.`,
      });
    }

    items.push({
      id,
      quantity,
      shade,
      previousPrice,
      product: current,
    });
  }

  const blocking = issues.some((issue) => issue.code !== "price_changed");
  const priceChanged = issues.some((issue) => issue.code === "price_changed");

  return {
    ok: issues.length === 0,
    blocking,
    priceChanged,
    items,
    issues,
  };
}
