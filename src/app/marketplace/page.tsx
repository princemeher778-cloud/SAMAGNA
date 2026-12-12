import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MarketplaceCatalog } from "@/components/marketplace/MarketplaceCatalog";

export const metadata: Metadata = {
  title: "Marketplace | SAMAGNA",
  description:
    "Browse verified forest produce with clear origin, grade, weight, and price details.",
};

export default function MarketplacePortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory-50">
      <Navbar />
      <main className="flex-1">
        <MarketplaceCatalog />
      </main>
      <Footer />
    </div>
  );
}
