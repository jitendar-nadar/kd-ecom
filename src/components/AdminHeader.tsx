"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions";
import { shop } from "@/lib/shop";

export function AdminHeader({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const onProducts = pathname === "/admin";
  const onOrders = pathname.startsWith("/admin/orders");
  const onNew = pathname === "/admin/products/new";

  return (
    <header className="site-header admin-header" style={{ viewTransitionName: "site-header" }}>
      <div className="header-inner">
        <Link className="brand" href={signedIn ? "/admin" : "/admin/login"}>
          <span className="mark">{shop.mark}</span>
          <span>
            <strong>{shop.name}</strong>
            <small>Store admin</small>
          </span>
        </Link>
        {signedIn ? (
          <nav className="admin-nav" aria-label="Admin">
            <Link
              className={onProducts ? "active" : ""}
              href="/admin"
              transitionTypes={onProducts ? undefined : ["nav-back"]}
            >
              Products
            </Link>
            <Link
              className={onOrders ? "active" : ""}
              href="/admin/orders"
              transitionTypes={onOrders ? undefined : ["nav-forward"]}
            >
              Orders
            </Link>
            <Link
              className={onNew ? "active" : ""}
              href="/admin/products/new"
              transitionTypes={["nav-forward"]}
            >
              Add product
            </Link>
            <Link href="/">View shop</Link>
            <form action={logoutAction}>
              <button className="btn ghost" type="submit">
                Sign out
              </button>
            </form>
          </nav>
        ) : (
          <nav className="admin-nav" aria-label="Admin">
            <Link href="/">Back to shop</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
