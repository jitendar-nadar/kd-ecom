import Link from "next/link";
import { BagLink } from "@/components/BagLink";
import { catalogHref, type CatalogQuery } from "@/lib/catalog";
import { categories, shop } from "@/lib/shop";

export function SiteHeader({
  admin = false,
  query,
}: {
  admin?: boolean;
  query?: CatalogQuery;
}) {
  const activeCategory = query?.category ?? "";

  return (
    <>
      {admin ? null : (
        <div className="topbar" style={{ viewTransitionName: "site-topbar" }}>
          <div className="topbar-inner">
            <p>Pickup in {shop.place}</p>
            <p>
              Order on WhatsApp or call{" "}
              <a href={`tel:${shop.phoneTel}`}>{shop.phoneDisplay}</a>
            </p>
          </div>
        </div>
      )}
      <header className="site-header" style={{ viewTransitionName: "site-header" }}>
        <div className="header-inner">
          <Link className="brand" href={admin ? "/admin" : "/"}>
            <span className="mark">{shop.mark}</span>
            <span>
              <strong>{shop.name}</strong>
              <small>{admin ? "Store admin" : "Beauty store"}</small>
            </span>
          </Link>
          {admin ? null : (
            <form className="header-search" action="/" method="get" role="search">
              {query?.category ? (
                <input type="hidden" name="category" value={query.category} />
              ) : null}
              {query?.brand ? <input type="hidden" name="brand" value={query.brand} /> : null}
              {query?.price ? <input type="hidden" name="price" value={query.price} /> : null}
              {query?.sort && query.sort !== "newest" ? (
                <input type="hidden" name="sort" value={query.sort} />
              ) : null}
              <label className="sr-only" htmlFor="shop-search">
                Search products
              </label>
              <span className="search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                  <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M16 16.5 20 20.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <input
                key={query?.q ?? ""}
                id="shop-search"
                name="q"
                type="search"
                defaultValue={query?.q ?? ""}
                placeholder="Search brands and products"
              />
              <button type="submit">Search</button>
            </form>
          )}
          <nav className="header-links" aria-label={admin ? "Admin" : "Shop"}>
            {admin ? (
              <>
                <Link href="/">View shop</Link>
                <Link href="/admin/products/new">Add product</Link>
              </>
            ) : (
              <>
                <a className="header-call" href={`tel:${shop.phoneTel}`}>
                  Call
                </a>
                <Link href="/orders">Orders</Link>
                <BagLink />
                <a
                  className="header-whatsapp"
                  href={`https://wa.me/${shop.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              </>
            )}
          </nav>
        </div>
        {admin ? null : (
          <nav className="dept-nav" aria-label="Product category">
            <div className="dept-nav-inner">
              <Link
                className={!activeCategory ? "active" : ""}
                href={catalogHref({ ...query, category: "" })}
              >
                All products
              </Link>
              {categories.map((item) => (
                <Link
                  key={item}
                  className={activeCategory === item ? "active" : ""}
                  href={catalogHref({ ...query, category: item })}
                >
                  {item}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
