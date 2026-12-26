import Link from "next/link";
import { AddToBagButton } from "@/components/AddToBagButton";
import { enquiryMessage, shop, whatsappHref } from "@/lib/shop";
import type { Product } from "@/lib/products";

export function ContactButtons({
  product,
  compact = false,
}: {
  product?: Product;
  compact?: boolean;
}) {
  if (!product) {
    return (
      <div className={compact ? "contact-row compact" : "contact-row"}>
        <a
          className="btn whatsapp"
          href={whatsappHref(
            `Hello ${shop.name}, I would like to ask about branded beauty products and cosmetics.`,
          )}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        <a className="btn ghost" href={`tel:${shop.phoneTel}`}>
          {compact ? "Call" : `Call ${shop.phoneDisplay}`}
        </a>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const needsShade = product.shades.length > 0;

  return (
    <div className={compact ? "contact-row compact" : "contact-row"}>
      {soldOut ? (
        <a
          className="btn whatsapp"
          href={whatsappHref(enquiryMessage(product.brand, product.name))}
          target="_blank"
          rel="noreferrer"
        >
          Ask on WhatsApp
        </a>
      ) : needsShade ? (
        <Link className="btn" href={`/products/${product.id}`}>
          Choose shade
        </Link>
      ) : (
        <AddToBagButton product={product} compact={compact} />
      )}
      <a className="btn ghost" href={`tel:${shop.phoneTel}`}>
        {compact ? "Call" : `Call ${shop.phoneDisplay}`}
      </a>
    </div>
  );
}
