import Link from "next/link";
import { PageTransition } from "@/components/PageTransition";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className="shell">
          <div className="panel narrow">
            <p className="kicker">Shop</p>
            <h1>That product is not listed.</h1>
            <p className="lede">It may have been sold or hidden from the shop.</p>
            <p className="not-found-actions">
              <Link className="btn" href="/" transitionTypes={["nav-back"]}>
                Back to the shop
              </Link>
            </p>
          </div>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
