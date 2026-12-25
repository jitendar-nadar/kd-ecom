import Link from "next/link";
import { categories, shop } from "@/lib/shop";

export function SiteFooter() {
  return (
    <footer className="site-footer" style={{ viewTransitionName: "site-footer" }}>
      <div className="footer-inner">
        <div>
          <p className="footer-brand">{shop.name}</p>
          <p>Branded beauty products and cosmetics in {shop.place}.</p>
        </div>
        <div>
          <p className="footer-title">Shop</p>
          <Link href="/">All products</Link>
          {categories.slice(0, 4).map((item) => (
            <Link key={item} href={`/?category=${encodeURIComponent(item)}`}>
              {item}
            </Link>
          ))}
        </div>
        <div>
          <p className="footer-title">Order</p>
          <a href={`tel:${shop.phoneTel}`}>{shop.phoneDisplay}</a>
          <a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <p>Confirm the product, price, and pickup by message or call.</p>
        </div>
      </div>
      <div className="footer-base">
        <p>
          {shop.name} · {shop.place}
        </p>
        <Link href="/admin">Admin</Link>
      </div>
    </footer>
  );
}
