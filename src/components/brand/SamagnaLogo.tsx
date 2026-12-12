import Link from "next/link";

interface SamagnaLogoProps {
  variant?: "dark" | "light";
  showSubtitle?: boolean;
  href?: string;
  size?: "sm" | "md";
}

export function SamagnaLogo({
  variant = "dark",
  showSubtitle = false,
  href = "/",
  size = "md",
}: SamagnaLogoProps) {
  const isLight = variant === "light";
  const iconSize = size === "sm" ? "h-9 w-9" : "h-10 w-10";

  const content = (
    <span className="inline-flex items-center gap-3 group">
      <span
        className={`relative flex ${iconSize} shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-[1.03] ${
          isLight
            ? "bg-leaf-600/25 ring-1 ring-leaf-200/30"
            : "bg-forest-900 shadow-sm ring-1 ring-forest-950/10"
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
        >
          {/* Outer forest canopy ring */}
          <path
            d="M20 4.5C11.44 4.5 4.5 11.44 4.5 20C4.5 28.56 11.44 35.5 20 35.5C28.56 35.5 35.5 28.56 35.5 20"
            stroke={isLight ? "#A7D7B8" : "#74C69D"}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Botanical leaf */}
          <path
            d="M29.5 9.5C22.2 9.5 16.5 14.3 15.3 21.3C14.7 24.7 15.8 27.6 15.8 27.6C15.8 27.6 18.7 28.7 22.1 28.1C29.1 26.9 33.9 21.2 33.9 13.9C33.9 11.4 31.9 9.5 29.5 9.5Z"
            fill={isLight ? "#D8F3DC" : "#40916C"}
            fillOpacity={isLight ? "0.28" : "0.9"}
            stroke={isLight ? "#D8F3DC" : "#D8F3DC"}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Leaf central vein / root stem */}
          <path
            d="M12.5 30.5C15.8 27.2 21.2 21.8 28 15"
            stroke={isLight ? "#FAF7F0" : "#FAF7F0"}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-xl font-semibold tracking-tight ${
            isLight ? "text-cream-50" : "text-forest-950"
          }`}
        >
          SAMAGNA
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 text-[11px] font-medium uppercase tracking-[0.14em] ${
              isLight ? "text-leaf-200/80" : "text-leaf-700"
            }`}
          >
            Forest Produce Network
          </span>
        )}
      </span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label="SAMAGNA Home"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500 rounded-xl"
    >
      {content}
    </Link>
  );
}
