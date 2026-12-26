import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { PageTransition } from "@/components/PageTransition";
import { ProductCard } from "@/components/ProductCard";
import { ProductOrder } from "@/components/ProductOrder";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { catalogHref, parseCatalogQuery, similarProducts } from "@/lib/catalog";
import { getListedProducts, getProduct, stockLabel } from "@/lib/products";
import { brandInitials, categoryClass, formatPrice, shop } from "@/lib/shop";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product || !product.listed) notFound();
  const related = similarProducts(product, await getListedProducts());
  const relatedShareCategory = related.some((item) => item.category === product.category);

  return (
    <>
      <SiteHeader query={parseCatalogQuery({ category: product.category })} />
      <PageTransition>
        <main className="shell product-page">
          <p className="breadcrumb">
            <Link href="/" transitionTypes={["nav-back"]}>
              Home
            </Link>
            {" / "}
            <Link
              href={`/?category=${encodeURIComponent(product.category)}`}
              transitionTypes={["nav-back"]}
            >
              {product.category}
            </Link>
            {" / "}
            {product.brand} {product.name}
          </p>
          <div className="product-detail">
            <ViewTransition name={`product-${product.id}`} share="morph" default="none">
              <div className="product-photo large">
                {product.image ? (
                  <Image
                    src={product.image}
                    alt={`${product.brand} ${product.name}`}
                    fill
                    sizes="(max-width: 800px) 100vw, 50vw"
                    priority
                  />
                ) : (
                  <span className={`photo-fallback ${categoryClass(product.category)}`}>
                    <strong>{brandInitials(product.brand)}</strong>
                    <small>{product.brand}</small>
                  </span>
                )}
              </div>
            </ViewTransition>
            <div className="product-copy">
              <p className="product-brand">{product.brand}</p>
              <h1>{product.name}</h1>
              <p className="price-line large">{formatPrice(product.price)}</p>
              <p className={product.stock > 0 ? "stock-line" : "stock-line out"}>
                {stockLabel(product)}
              </p>
              {product.description ? <p className="lede">{product.description}</p> : null}
              <ul className="spec-list">
                <li>
                  <strong>Category</strong> {product.category}
                </li>
                {product.size ? (
                  <li>
                    <strong>Size</strong> {product.size}
                  </li>
                ) : null}
                <li>
                  <strong>Stock</strong> {stockLabel(product)}
                </li>
                {product.shades.length > 0 ? (
                  <li>
                    <strong>Shades</strong> Choose one before adding to the bag
                  </li>
                ) : null}
                <li>
                  <strong>Pickup</strong> {shop.place}
                </li>
                <li>
                  <strong>Hours</strong> {shop.hours}
                </li>
                <li>
                  <strong>Delivery</strong> {shop.deliveryArea}
                </li>
              </ul>
              <p className="lede">
                Add the product to your bag, then send your name, phone, and pickup or
                delivery note on WhatsApp. You can also call {shop.phoneDisplay}.
              </p>
              <ProductOrder product={product} />
            </div>
          </div>
          {related.length > 0 ? (
            <section className="similar-products" aria-labelledby="similar-heading">
              <div className="catalog-toolbar">
                <div>
                  <h2 id="similar-heading">Similar products</h2>
                  <p>
                    {relatedShareCategory
                      ? `More from ${product.category.toLowerCase()} and nearby products.`
                      : "More products from the shop."}
                  </p>
                </div>
                <Link href={catalogHref({ category: product.category })}>See all {product.category}</Link>
              </div>
              <div className="product-grid">
                {related.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </section>
          ) : null}
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
