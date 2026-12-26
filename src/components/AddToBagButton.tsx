"use client";

import { useState } from "react";
import { useBag } from "@/components/BagProvider";
import type { Product } from "@/lib/products";

export function AddToBagButton({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const { addItem } = useBag();
  const [message, setMessage] = useState("");

  function onAdd() {
    const result = addItem({
      id: product.id,
      brand: product.brand,
      name: product.name,
      price: product.price,
      shade: "",
      image: product.image,
      stock: product.stock,
      shades: product.shades,
      shadeStock: product.shadeStock,
    });
    setMessage(result.ok ? "Added to bag" : (result.message ?? "Could not add this product."));
    if (result.ok) {
      window.setTimeout(() => setMessage(""), 1800);
    }
  }

  return (
    <div className={compact ? "add-bag compact" : "add-bag"}>
      <button className="btn" type="button" onClick={onAdd}>
        {message === "Added to bag" ? "Added" : "Add to bag"}
      </button>
      {message ? <p className="bag-feedback">{message}</p> : null}
    </div>
  );
}
