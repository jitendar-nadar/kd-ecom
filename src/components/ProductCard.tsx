import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { ContactButtons } from "@/components/ContactButtons";
import { stockLabel, type Product } from "@/lib/products";
import { brandInitials, categoryClass, formatPrice } from "@/lib/shop";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <ViewTransition name={`product-${product.id}`} share="morph" default="none">
        <Link
          className="product-photo"
          href={`/products/${product.id}`}
          transitionTypes={["nav-forward"]}
        >
          {product.image ? (
            <Image
              src={product.image}
              alt={`${product.brand} ${product.name}`}
              fill
              sizes="(max-width: 700px) 50vw, 25vw"
            />
          ) : (
            <span className={`photo-fallback ${categoryClass(product.category)}`}>
              <strong>{brandInitials(product.brand)}</strong>
              <small>{product.brand}</small>
            </span>
          )}
          <span className="product-chip">{product.category}</span>
          {product.stock <= 0 ? <span className="product-chip sold-out">Sold out</span> : null}
        </Link>
      </ViewTransition>
      <div className="product-body">
        <p className="product-brand">{product.brand}</p>
        <h2>
          <Link href={`/products/${product.id}`} transitionTypes={["nav-forward"]}>
            {product.name}
          </Link>
        </h2>
        <p className="product-meta">
          {product.size ? product.size : product.category}
        </p>
        <p className="price-line">{formatPrice(product.price)}</p>
        <p className={product.stock > 0 ? "stock-line" : "stock-line out"}>
          {stockLabel(product)}
        </p>
        <ContactButtons product={product} compact />
      </div>
    </article>
  );
}
