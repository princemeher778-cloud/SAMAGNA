import type { Metadata } from "next";
import { PublicTransparencyPortal } from "@/components/public-transparency/PublicTransparencyPortal";

export const metadata: Metadata = {
  title: "Public Transparency | SAMAGNA",
  description:
    "See where forest products come from, how much passed quality checks, and how communities are paid.",
};

export default function TransparencyPortalPage() {
  return <PublicTransparencyPortal />;
}
