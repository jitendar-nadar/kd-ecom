import {
  enquiryMessage,
  saleMessage,
  shop,
  whatsappHref,
} from "@/lib/shop";
import type { Product } from "@/lib/products";

export function ContactButtons({
  product,
  compact = false,
}: {
  product?: Product;
  compact?: boolean;
}) {
  const href = product
    ? whatsappHref(
        product.price != null
          ? saleMessage(product.brand, product.name, product.price)
          : enquiryMessage(product.brand, product.name),
      )
    : whatsappHref(
        `Hello ${shop.name}, I would like to ask about branded beauty products and cosmetics.`,
      );

  return (
    <div className={compact ? "contact-row compact" : "contact-row"}>
      <a className="btn whatsapp" href={href} target="_blank" rel="noreferrer">
        {product ? "Buy on WhatsApp" : "WhatsApp"}
      </a>
      <a className="btn ghost" href={`tel:${shop.phoneTel}`}>
        {compact ? "Call" : `Call ${shop.phoneDisplay}`}
      </a>
    </div>
  );
}
