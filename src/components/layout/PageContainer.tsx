import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  spacing?: "none" | "compact" | "default" | "editorial";
}

const SPACING_CLASSES: Record<NonNullable<PageContainerProps["spacing"]>, string> = {
  none: "",
  compact: "py-6 sm:py-8",
  default: "py-10 sm:py-12",
  editorial: "py-14 sm:py-20",
};

/**
 * Shared layout container enforcing SAMAGNA's 1240px max width
 * and consistent horizontal page gutters across all routes.
 */
export function PageContainer({
  children,
  className = "",
  spacing = "none",
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8 ${SPACING_CLASSES[spacing]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
