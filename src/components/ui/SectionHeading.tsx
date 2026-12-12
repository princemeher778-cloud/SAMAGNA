interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isLight = tone === "light";

  return (
    <div
      className={`max-w-3xl ${isCenter ? "mx-auto text-center" : "text-left"}`}
    >
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${
          isLight
            ? "bg-leaf-600/25 text-leaf-200 ring-1 ring-leaf-200/25"
            : "bg-leaf-100 text-forest-800 ring-1 ring-sage-border"
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isLight ? "bg-leaf-200" : "bg-leaf-600"
          }`}
          aria-hidden="true"
        />
        {eyebrow}
      </div>
      <h2
        className={`mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15] ${
          isLight ? "text-cream-50" : "text-forest-950"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-base leading-relaxed sm:text-lg ${
            isLight ? "text-cream-100/80" : "text-earth-700"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
