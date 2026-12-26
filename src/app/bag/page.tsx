import { BagCheckout } from "@/components/BagCheckout";
import { PageTransition } from "@/components/PageTransition";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = {
  title: "Bag · KAVÉRA",
  description: "Review your KAVÉRA bag, add your details, and send the order on WhatsApp.",
};

export default function BagPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main className="shell bag-page">
          <BagCheckout />
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
