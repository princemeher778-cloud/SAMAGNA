import type { Metadata } from "next";
import { PortalPlaceholder } from "@/components/portals/PortalPlaceholder";
import { SAMAGNA_PORTALS } from "@/data/samagna";

const portal = SAMAGNA_PORTALS.find((item) => item.id === "marketplace")!;

export const metadata: Metadata = {
  title: `${portal.name} | SAMAGNA`,
  description: portal.shortDescription,
};

export default function MarketplacePortalPage() {
  return <PortalPlaceholder portal={portal} />;
}
