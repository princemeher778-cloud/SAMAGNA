import type { Metadata } from "next";
import { CommunityDashboard } from "@/components/community/CommunityDashboard";

export const metadata: Metadata = {
  title: "Community Portal Dashboard | SAMAGNA",
  description:
    "SAMAGNA Community Portal dashboard for forest produce collectors and SHGs to view demo collection totals, batch tracking, market price references, collector cards, and produce analytics.",
};

export default function CommunityPortalPage() {
  return <CommunityDashboard />;
}
