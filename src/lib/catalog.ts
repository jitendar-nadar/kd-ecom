import type { Product } from "@/lib/products";
import { categories, type Category } from "@/lib/shop";

export const catalogSorts = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;

export const priceFilters = [
  { value: "", label: "Any price" },
  { value: "under-200", label: "Under ₹200" },
  { value: "200-399", label: "₹200 – ₹399" },
  { value: "400-plus", label: "₹400 and above" },
] as const;

export type CatalogSort = (typeof catalogSorts)[number]["value"];
export type PriceFilter = (typeof priceFilters)[number]["value"];

export type CatalogQuery = {
  q: string;
  category: Category | "";
  brand: string;
  price: PriceFilter;
  sort: CatalogSort;
};

type RawSearchParams = {
  q?: string | string[];
  category?: string | string[];
  brand?: string | string[];
  price?: string | string[];
  sort?: string | string[];
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function isCategory(value: string): value is Category {
  return (categories as readonly string[]).includes(value);
}

function isSort(value: string): value is CatalogSort {
  return catalogSorts.some((item) => item.value === value);
}

function isPrice(value: string): value is PriceFilter {
  return priceFilters.some((item) => item.value === value);
}

export function parseCatalogQuery(params: RawSearchParams): CatalogQuery {
  const category = firstValue(params.category).trim();
  const sort = firstValue(params.sort).trim();
  const price = firstValue(params.price).trim();

  return {
    q: firstValue(params.q).trim(),
    category: isCategory(category) ? category : "",
    brand: firstValue(params.brand).trim(),
    price: isPrice(price) ? price : "",
    sort: isSort(sort) ? sort : "newest",
  };
}

export function catalogHref(query: Partial<CatalogQuery>) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.brand) params.set("brand", query.brand);
  if (query.price) params.set("price", query.price);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

export function hasActiveFilters(query: CatalogQuery) {
  return Boolean(query.q || query.category || query.brand || query.price || query.sort !== "newest");
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesSearch(product: Product, q: string) {
  if (!q) return true;
  const haystack = normalize(
    [product.brand, product.name, product.category, product.size, product.description].join(" "),
  );
  return normalize(q)
    .split(" ")
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function matchesPrice(price: number, filter: PriceFilter) {
  if (filter === "under-200") return price < 200;
  if (filter === "200-399") return price >= 200 && price <= 399;
  if (filter === "400-plus") return price >= 400;
  return true;
}

export function uniqueBrands(products: Product[]) {
  return [...new Set(products.map((product) => product.brand))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function similarProducts(current: Product, products: Product[], limit = 4) {
  return products
    .filter((product) => product.listed && product.id !== current.id)
    .map((product) => {
      const sameCategory = product.category === current.category ? 100 : 0;
      const sameBrand =
        product.brand.toLowerCase() === current.brand.toLowerCase() ? 40 : 0;
      const priceGap = Math.abs(product.price - current.price);
      const priceScore = Math.max(0, 20 - priceGap / 50);
      return { product, score: sameCategory + sameBrand + priceScore };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.product.brand.localeCompare(b.product.brand) ||
        a.product.name.localeCompare(b.product.name),
    )
    .slice(0, limit)
    .map((item) => item.product);
}

export function filterListedProducts(products: Product[], query: CatalogQuery) {
  const visible = products.filter((product) => {
    if (query.category && product.category !== query.category) return false;
    if (query.brand && product.brand.toLowerCase() !== query.brand.toLowerCase()) return false;
    if (!matchesPrice(product.price, query.price)) return false;
    return matchesSearch(product, query.q);
  });

  return visible.sort((a, b) => {
    if (query.sort === "price-asc") return a.price - b.price || a.name.localeCompare(b.name);
    if (query.sort === "price-desc") return b.price - a.price || a.name.localeCompare(b.name);
    if (query.sort === "name") {
      return `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
