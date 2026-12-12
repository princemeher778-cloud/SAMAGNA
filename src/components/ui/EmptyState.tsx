import type { ReactNode } from "react";
import {
  SamagnaIllustration,
  type SamagnaIllustrationName,
} from "@/components/illustrations/SamagnaIllustrations";

interface EmptyStateProps {
  illustration?: SamagnaIllustrationName;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  illustration = "empty",
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-warm-border bg-white px-6 py-10 text-center">
      <SamagnaIllustration name={illustration} className="h-16 w-16" />
      <h3 className="mt-4 font-ui-heading text-base font-bold text-forest-950">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-earth-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
