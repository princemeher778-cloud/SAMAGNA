import type { ProduceVisualKey } from "@/components/illustrations/ProducePlate";
import type { SamagnaIllustrationName } from "@/components/illustrations/SamagnaIllustrations";

/**
 * Central asset registry for SAMAGNA.
 * Keeps editorial photography distinct from produce plates and action illustrations.
 */
export const SAMAGNA_MEDIA = {
  heroEditorialPhoto: {
    src: "/images/forest-produce.jpg",
    alt: "Harvested forest produce sorted cleanly for community aggregation and market preparation",
    caption: "Forest produce prepared by community collectives",
  },
  producePlates: {
    "wild-forest-honey": "wild-forest-honey" as ProduceVisualKey,
    "forest-tamarind": "forest-tamarind" as ProduceVisualKey,
    "sun-dried-mahua": "sun-dried-mahua" as ProduceVisualKey,
    "sal-seeds": "sal-seeds" as ProduceVisualKey,
  },
  actionIllustrations: {
    collect: "collection" as SamagnaIllustrationName,
    check: "sorting" as SamagnaIllustrationName,
    track: "tracking" as SamagnaIllustrationName,
    sell: "marketplace" as SamagnaIllustrationName,
    weigh: "weighing" as SamagnaIllustrationName,
    pay: "payments" as SamagnaIllustrationName,
    verify: "verification" as SamagnaIllustrationName,
    transport: "transport" as SamagnaIllustrationName,
  },
} as const;
