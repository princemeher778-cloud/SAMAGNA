import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AiAuditPortalView } from "@/components/portals/AiAuditPortalView";

export const metadata: Metadata = {
  title: "Quality Review & Admin | SAMAGNA",
  description:
    "Review flagged batches, approve community accounts, check reports, and resolve reported problems.",
};

export default function AiAuditPortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory-50">
      <Navbar />
      <main className="flex-1">
        <AiAuditPortalView />
      </main>
      <Footer />
    </div>
  );
}
