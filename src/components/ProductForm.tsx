"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import {
  createProductAction,
  updateProductAction,
  type ActionState,
} from "@/lib/actions";
import type { Product } from "@/lib/products";
import { categories } from "@/lib/shop";

const initial: ActionState = {};

export function ProductForm({ product }: { product?: Product }) {
  const action = product ? updateProductAction : createProductAction;
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <form className="stack-form product-form" action={formAction}>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <label>
        Brand
        <input name="brand" defaultValue={product?.brand} required placeholder="Lakme, Maybelline, Mamaearth…" />
      </label>
      <label>
        Product name
        <input name="name" defaultValue={product?.name} required />
      </label>
      <label>
        Category
        <select name="category" defaultValue={product?.category ?? "Skincare"}>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
      <div className="form-split">
        <label>
          Size
          <input
            name="size"
            defaultValue={product?.size ?? ""}
            placeholder="50 ml, 30 g, pack of 1"
          />
        </label>
        <label>
          Sale price (₹)
          <input
            name="price"
            type="number"
            min="0"
            step="1"
            defaultValue={product?.price ?? ""}
            required
          />
        </label>
      </div>
      <label>
        Description
        <textarea
          name="description"
          rows={4}
          defaultValue={product?.description}
          placeholder="Shade, skin type, key ingredients, and how to use it."
        />
      </label>
      {product?.image ? (
        <div className="form-preview">
          <div className="admin-thumb">
            <Image src={product.image} alt="" fill sizes="72px" />
          </div>
          <p>Current photograph. Choose a new file to replace it.</p>
        </div>
      ) : null}
      <label>
        Photograph
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
      </label>
      <label className="check">
        <input name="listed" type="checkbox" defaultChecked={product?.listed ?? true} />
        Show this product in the customer shop
      </label>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      <div className="form-actions">
        <Link className="btn ghost" href="/admin" transitionTypes={["nav-back"]}>
          Back to products
        </Link>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : product ? "Save product" : "Add product"}
        </button>
      </div>
    </form>
  );
}
