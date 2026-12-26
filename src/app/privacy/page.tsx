import { PageTransition } from "@/components/PageTransition";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { shop } from "@/lib/shop";

export const metadata = {
  title: "Privacy · KAVÉRA",
  description: "How KAVÉRA uses customer details for shop orders in Valliyur.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className="shell">
          <article className="panel">
            <p className="kicker">Shop</p>
            <h1>Privacy</h1>
            <p className="lede">
              KAVÉRA uses a small set of details so the shop can take and fulfil an order.
              There is no online payment in this shop.
            </p>
            <h2>What is saved</h2>
            <p>
              When you send an order, the shop saves your name, mobile number, pickup or
              delivery choice, delivery address or pickup note, the products, shades, and
              quantities. The order is stored for {shop.name} in Valliyur so admin can
              confirm it.
            </p>
            <h2>How it is used</h2>
            <p>
              These details are used to check stock, prepare pickup or delivery in{" "}
              {shop.deliveryArea}, and contact you on WhatsApp or by phone at{" "}
              {shop.phoneDisplay}. Order messages also open in WhatsApp on your device.
            </p>
            <h2>What is not collected</h2>
            <p>
              The shop does not take card payments, and it does not ask for an account
              password. The shop and the customer app keep the bag and recent order
              numbers on the device so you can check status later.
            </p>
            <h2>Contact</h2>
            <p>
              For a privacy question, call or WhatsApp {shop.phoneDisplay}. Pickup is in{" "}
              {shop.place}.
            </p>
          </article>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
