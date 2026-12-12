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
  tone = "light",
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = tone === "dark";

  return (
    <div className={isCenter ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p
        className={`font-ui-heading text-xs font-bold uppercase tracking-[0.14em] ${
          isDark ? "text-sage-200" : "text-canopy-800"
        }`}
      >
        {eyebrow}
      </p>
      <h2
        className={`mt-2.5 font-display text-3xl font-normal tracking-tight sm:text-4xl ${
          isDark ? "text-ivory-50" : "text-forest-950"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-3 text-base leading-relaxed ${
            isDark ? "text-ivory-50/80" : "text-earth-700"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
