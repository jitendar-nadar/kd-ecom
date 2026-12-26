import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { BagProvider } from "@/components/BagProvider";
import "./globals.css";

const sans = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "KAVÉRA · Branded beauty products in Valliyur",
  description:
    "Branded beauty products and cosmetics for sale from KAVÉRA in Valliyur. Ask on WhatsApp or call to buy.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${display.variable}`}>
      <body>
        <BagProvider>{children}</BagProvider>
      </body>
    </html>
  );
}
