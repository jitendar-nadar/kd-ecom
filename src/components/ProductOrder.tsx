"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useBag } from "@/components/BagProvider";
import { enquiryMessage, shop, whatsappHref } from "@/lib/shop";
import type { Product } from "@/lib/products";
import { shadeQuantity, shadeStockLabel } from "@/lib/stock";

export function ProductOrder({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useBag();
  const soldOut = product.stock <= 0;
  const firstAvailable =
    product.shades.find((shade) => shadeQuantity(product, shade) > 0) ?? "";
  const [shade, setShade] = useState(product.shades.length === 1 ? firstAvailable : "");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  const needsShade = product.shades.length > 0;
  const selectedStock = needsShade ? (shade ? shadeQuantity(product, shade) : 0) : product.stock;
  const maxQuantity = Math.max(1, selectedStock);
  const canOrder = !soldOut && (!needsShade || (Boolean(shade) && selectedStock > 0));

  const payload = useMemo(
    () => ({
      id: product.id,
      brand: product.brand,
      name: product.name,
      price: product.price,
      shade,
      image: product.image,
      stock: selectedStock,
      shades: product.shades,
      shadeStock: product.shadeStock,
      quantity,
    }),
    [product, shade, quantity, selectedStock],
  );

  function addToBag(goToBag: boolean) {
    if (needsShade && !shade) {
      setMessage("Choose a shade before adding this product.");
      return;
    }
    if (selectedStock <= 0) {
      setMessage("That shade is sold out.");
      return;
    }
    const result = addItem(payload);
    if (!result.ok) {
      setMessage(result.message ?? "Could not add this product.");
      return;
    }
    setMessage("Added to bag");
    if (goToBag) router.push("/bag");
  }

  if (soldOut) {
    return (
      <div className="product-order">
        <p className="stock-line out">Sold out</p>
        <div className="contact-row">
          <a
            className="btn whatsapp"
            href={whatsappHref(enquiryMessage(product.brand, product.name))}
            target="_blank"
            rel="noreferrer"
          >
            Ask on WhatsApp
          </a>
          <a className="btn ghost" href={`tel:${shop.phoneTel}`}>
            Call {shop.phoneDisplay}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="product-order">
      {needsShade ? (
        <fieldset className="shade-picker">
          <legend>Choose a shade</legend>
          <div className="shade-options">
            {product.shades.map((option) => {
              const optionStock = shadeQuantity(product, option);
              return (
                <button
                  key={option}
                  className={shade === option ? "shade-chip active" : "shade-chip"}
                  type="button"
                  disabled={optionStock <= 0}
                  onClick={() => {
                    setShade(option);
                    setQuantity(1);
                    setMessage("");
                  }}
                >
                  {option}
                  {optionStock <= 0
                    ? " · Sold out"
                    : optionStock <= 3
                      ? ` · ${optionStock} left`
                      : ` · ${optionStock}`}
                </button>
              );
            })}
          </div>
          {shade ? <p className="stock-line">{shadeStockLabel(product, shade)}</p> : null}
        </fieldset>
      ) : null}

      <label className="qty-field">
        Quantity
        <input
          type="number"
          min={1}
          max={maxQuantity}
          value={quantity}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (!Number.isFinite(next)) return;
            setQuantity(Math.min(maxQuantity, Math.max(1, Math.round(next))));
          }}
        />
      </label>

      <div className="contact-row">
        <button className="btn" type="button" disabled={!canOrder} onClick={() => addToBag(false)}>
          Add to bag
        </button>
        <button
          className="btn whatsapp"
          type="button"
          disabled={!canOrder}
          onClick={() => addToBag(true)}
        >
          Buy now
        </button>
        <a className="btn ghost" href={`tel:${shop.phoneTel}`}>
          Call {shop.phoneDisplay}
        </a>
      </div>
      {message ? <p className="bag-feedback">{message}</p> : null}
    </div>
  );
}
