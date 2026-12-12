import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { OperationsPortalView } from "@/components/portals/OperationsPortalView";

export const metadata: Metadata = {
  title: "Sorting and Quality Checks | SAMAGNA",
  description:
    "Log incoming produce, sort and grade batches, run quality checks, and manage product transport.",
};

export default function OperationsPortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory-50">
      <Navbar />
      <main className="flex-1">
        <OperationsPortalView />
      </main>
      <Footer />
    </div>
  );
}
