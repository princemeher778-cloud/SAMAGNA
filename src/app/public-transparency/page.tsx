import type { Metadata } from "next";
import { PublicTransparencyPortal } from "@/components/public-transparency/PublicTransparencyPortal";

export const metadata: Metadata = {
  title: "Public Transparency Dashboard | SAMAGNA",
  description:
    "Open-access SAMAGNA transparency portal showcasing aggregated forest produce collections, indicative price benchmarks, supply-chain progression, SHG participation, payment aggregates, quality inspections, and audit summaries.",
};

export default function PublicTransparencyPage() {
  return <PublicTransparencyPortal />;
}
