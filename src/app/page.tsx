import Link from "next/link";
import { ViewTransition } from "react";
import { CatalogFilters } from "@/components/CatalogFilters";
import { PageTransition } from "@/components/PageTransition";
import { ContactButtons } from "@/components/ContactButtons";
import { ProductCard } from "@/components/ProductCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  filterListedProducts,
  hasActiveFilters,
  parseCatalogQuery,
  uniqueBrands,
} from "@/lib/catalog";
import { shopOpenState } from "@/lib/hours";
import { getListedProducts } from "@/lib/products";
import { shop } from "@/lib/shop";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    brand?: string | string[];
    price?: string | string[];
    sort?: string | string[];
  }>;
}) {
  const query = parseCatalogQuery(await searchParams);
  const products = await getListedProducts();
  const visible = filterListedProducts(products, query);
  const brands = uniqueBrands(products);
  const hours = shopOpenState();

  return (
    <>
      <SiteHeader query={query} />
      <PageTransition>
        <main className="shell">
          <section className="store-banner">
            <div>
              <p className="kicker">{shop.place}</p>
              <h1>Branded beauty products and cosmetics</h1>
              <p className="lede">
                Shop listed products from trusted brands. Add them to your bag,
                then send the order on WhatsApp or call {shop.phoneDisplay}.
              </p>
              <ContactButtons />
              {hours.open ? null : <p className="form-error">{hours.closedMessage}</p>}
            </div>
            <ul className="banner-points">
              <li>Authentic branded products</li>
              <li>Pickup in Valliyur</li>
              <li>Delivery in {shop.deliveryArea} · {shop.hours}</li>
            </ul>
          </section>

          <section className="catalog">
            <div className="catalog-toolbar">
              <h2>{query.category || "All products"}</h2>
              <p>
                {visible.length} {visible.length === 1 ? "product" : "products"}
              </p>
            </div>

            <CatalogFilters
              query={query}
              brands={brands}
              resultCount={visible.length}
              totalCount={products.length}
            />

            {visible.length === 0 ? (
              <div className="empty">
                <h3>
                  {hasActiveFilters(query)
                    ? "No products match these filters."
                    : "No products listed yet."}
                </h3>
                <p>
                  {hasActiveFilters(query)
                    ? "Try another search, brand, or price range."
                    : "New beauty products will appear here once they are added from admin."}
                </p>
                {hasActiveFilters(query) ? (
                  <p className="not-found-actions">
                    <Link className="btn" href="/">
                      View all products
                    </Link>
                  </p>
                ) : null}
              </div>
            ) : (
              <ViewTransition
                key={`${query.q}|${query.category}|${query.brand}|${query.price}|${query.sort}`}
                name="catalog-grid"
                share="auto"
                enter="auto"
                default="none"
              >
                <div className="product-grid">
                  {visible.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </ViewTransition>
            )}
          </section>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
