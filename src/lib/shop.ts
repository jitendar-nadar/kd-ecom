export const shop = {
  name: "KAVÉRA",
  mark: "Ka",
  tagline: "Beauty and cosmetics",
  place: "Valliyur, Tamil Nadu",
  phoneDisplay: "+91 98941 90755",
  phoneTel: "+919894190755",
  /** Digits only, with country code. Used for WhatsApp sale enquiries. */
  whatsapp: "919894190755",
};

export const categories = [
  "Skincare",
  "Makeup",
  "Haircare",
  "Fragrance",
  "Body care",
  "Beauty tools",
  "Other",
] as const;

export type Category = (typeof categories)[number];

export function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function brandInitials(brand: string) {
  return brand
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function categoryClass(category: string) {
  return `cat-${category.toLowerCase().replace(/\s+/g, "-")}`;
}

export function productTitle(brand: string, name: string) {
  return `${brand} ${name}`.trim();
}

export function whatsappHref(message: string) {
  return `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function saleMessage(brand: string, name: string, price: number) {
  return `Hello ${shop.name}, I would like to buy ${productTitle(brand, name)} listed at ${formatPrice(price)}.`;
}

export function enquiryMessage(brand: string, name: string) {
  return `Hello ${shop.name}, I would like to ask about ${productTitle(brand, name)}.`;
}
