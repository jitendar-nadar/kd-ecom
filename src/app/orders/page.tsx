import { OrderLookup } from "@/components/OrderLookup";
import { PageTransition } from "@/components/PageTransition";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = {
  title: "Orders · KAVÉRA",
  description: "Check a KAVÉRA order with the order number and mobile number.",
};

export default function OrdersPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className="shell bag-page">
          <OrderLookup />
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
