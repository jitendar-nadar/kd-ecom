export const shop = {
  name: "KAVÉRA",
  mark: "Ka",
  tagline: "Beauty and cosmetics",
  place: "Valliyur, Tamil Nadu",
  phoneDisplay: "+91 98941 90755",
  phoneTel: "+919894190755",
  /** Digits only, with country code. Used for WhatsApp sale enquiries. */
  whatsapp: "919894190755",
  hours: "Tue–Fri 10:00–20:00, Sat–Sun 09:00–20:00, Monday closed",
  deliveryArea: "Valliyur",
  deliveryFee: 40,
};

export function deliveryFeeFor(fulfillment: "pickup" | "delivery") {
  return fulfillment === "delivery" ? shop.deliveryFee : 0;
}

export function orderTotal(
  itemsTotal: number,
  fulfillment: "pickup" | "delivery",
) {
  return itemsTotal + deliveryFeeFor(fulfillment);
}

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

export function bagOrderMessage(
  items: Array<{
    brand: string;
    name: string;
    price: number;
    quantity: number;
    shade: string;
  }>,
  details: {
    name: string;
    phone: string;
    fulfillment: "pickup" | "delivery";
    note: string;
  },
  orderNumber?: string,
) {
  const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fee = deliveryFeeFor(details.fulfillment);
  const lines = [
    `Hello ${shop.name}, I would like to place this order.`,
    "",
  ];

  if (orderNumber) lines.push(`Order: ${orderNumber}`);

  lines.push(
    `Name: ${details.name}`,
    `Phone: ${details.phone}`,
    details.fulfillment === "delivery"
      ? `Pickup or delivery: Delivery in ${shop.deliveryArea}`
      : `Pickup or delivery: Pickup in ${shop.place}`,
    `Hours: ${shop.hours}`,
  );

  if (details.note) {
    lines.push(
      details.fulfillment === "delivery"
        ? `Delivery address: ${details.note}`
        : `Pickup note: ${details.note}`,
    );
  }

  lines.push("");

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${productTitle(item.brand, item.name)}`);
    if (item.shade) lines.push(`   Shade: ${item.shade}`);
    lines.push(`   Qty: ${item.quantity}`);
    lines.push(
      item.quantity > 1
        ? `   Price: ${formatPrice(item.price)} each`
        : `   Price: ${formatPrice(item.price)}`,
    );
  });

  lines.push("", `Items: ${formatPrice(itemsTotal)}`);
  if (fee > 0) lines.push(`Delivery fee: ${formatPrice(fee)}`);
  lines.push(`Total: ${formatPrice(itemsTotal + fee)}`, "", "Please confirm availability.");
  return lines.join("\n");
}
