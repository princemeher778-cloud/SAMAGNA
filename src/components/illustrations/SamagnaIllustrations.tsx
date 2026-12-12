import type { SVGProps } from "react";

export type SamagnaIllustrationName =
  | "collection"
  | "weighing"
  | "sorting"
  | "quality"
  | "tracking"
  | "payments"
  | "transport"
  | "marketplace"
  | "verification"
  | "empty";

interface IllustrationProps extends SVGProps<SVGSVGElement> {
  name: SamagnaIllustrationName;
}

/**
 * Cohesive, mature SVG illustration set for SAMAGNA.
 * Uses consistent 1.75px stroke weight and the core SAMAGNA palette
 * (#102D20, #204B36, #71947B, #B57C4B, #F6F3EA, #E7E0D2).
 */
export function SamagnaIllustration({
  name,
  className = "h-16 w-16",
  ...props
}: IllustrationProps) {
  const baseProps: SVGProps<SVGSVGElement> = {
    viewBox: "0 0 80 80",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className,
    "aria-hidden": true,
    ...props,
  };

  switch (name) {
    case "collection":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Woven harvest basket */}
          <path d="M20 42H60L55 60H25L20 42Z" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M17 42H63" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M29 42L31 60M40 42V60M51 42L49 60" stroke="#B57C4B" strokeWidth="1.5" strokeLinecap="round" />
          {/* Forest leaves & pods inside basket */}
          <path d="M34 38C28 33 28 24 35 20C40 24 41 32 34 38Z" fill="#71947B" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M44 40C42 32 47 24 55 22C57 29 53 37 44 40Z" fill="#204B36" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <circle cx="27" cy="37" r="3" fill="#B57C4B" stroke="#102D20" strokeWidth="1.5" />
        </svg>
      );

    case "weighing":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Hanging / platform balance scale */}
          <path d="M40 18V58" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M26 58H54" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M22 26H58" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" />
          {/* Left pan with produce sack */}
          <path d="M22 26L16 42H28L22 26Z" stroke="#204B36" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 42C15 46 18 48 22 48C26 48 29 46 29 42H15Z" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          {/* Right pan with weight */}
          <path d="M58 26L52 42H64L58 26Z" stroke="#204B36" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="53" y="36" width="10" height="6" rx="1" fill="#B57C4B" stroke="#102D20" strokeWidth="1.5" />
          <circle cx="40" cy="26" r="3" fill="#71947B" stroke="#102D20" strokeWidth="1.5" />
        </svg>
      );

    case "sorting":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Two sorting trays */}
          <rect x="16" y="22" width="21" height="16" rx="3" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          <rect x="43" y="22" width="21" height="16" rx="3" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          <circle cx="23" cy="30" r="2.5" fill="#204B36" />
          <circle cx="30" cy="30" r="2.5" fill="#204B36" />
          <circle cx="50" cy="30" r="2.5" fill="#B57C4B" />
          <circle cx="57" cy="30" r="2.5" fill="#71947B" />
          {/* Approved sorted tray below */}
          <rect x="20" y="45" width="40" height="14" rx="3" fill="#EDF2EE" stroke="#204B36" strokeWidth="1.75" />
          <path d="M33 52L38 56L48 48" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "quality":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Document / grade card */}
          <rect x="19" y="18" width="32" height="42" rx="4" fill="#FFFFFF" stroke="#102D20" strokeWidth="1.75" />
          <path d="M26 28H44M26 36H38" stroke="#71947B" strokeWidth="1.75" strokeLinecap="round" />
          {/* Inspection loupe */}
          <circle cx="48" cy="46" r="11" fill="#EDF2EE" stroke="#102D20" strokeWidth="1.75" />
          <path d="M43 46L46.5 49.5L53.5 42.5" stroke="#204B36" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M56 54L62 60" stroke="#102D20" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case "tracking":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Route path */}
          <path d="M22 54C22 44 34 44 40 40C46 36 58 36 58 26" stroke="#204B36" strokeWidth="1.75" strokeDasharray="3 3" strokeLinecap="round" />
          {/* Origin pin */}
          <circle cx="22" cy="54" r="5" fill="#71947B" stroke="#102D20" strokeWidth="1.75" />
          {/* Midpoint */}
          <circle cx="40" cy="40" r="4.5" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          {/* Destination pin */}
          <circle cx="58" cy="24" r="6" fill="#B57C4B" stroke="#102D20" strokeWidth="1.75" />
          <circle cx="58" cy="24" r="2" fill="#F6F3EA" />
        </svg>
      );

    case "payments":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Passbook / settlement card */}
          <rect x="16" y="24" width="48" height="32" rx="4" fill="#FFFFFF" stroke="#102D20" strokeWidth="1.75" />
          <path d="M16 33H64" stroke="#E7E0D2" strokeWidth="4" />
          {/* Rupee symbol */}
          <path d="M26 40H35M26 44H35M29 40C32 40 33 44 29 46L35 51" stroke="#204B36" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          {/* Settled check */}
          <circle cx="52" cy="45" r="6" fill="#EDF2EE" stroke="#204B36" strokeWidth="1.5" />
          <path d="M49.5 45L51.5 47L55 43" stroke="#102D20" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "transport":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Carrier truck */}
          <rect x="15" y="28" width="31" height="20" rx="2" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          <path d="M46 34H58L63 41V48H46V34Z" fill="#71947B" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <circle cx="25" cy="51" r="4.5" fill="#F6F3EA" stroke="#102D20" strokeWidth="1.75" />
          <circle cx="54" cy="51" r="4.5" fill="#F6F3EA" stroke="#102D20" strokeWidth="1.75" />
          <path d="M22 38H39" stroke="#B57C4B" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );

    case "marketplace":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Awning / market stall */}
          <path d="M16 28L20 19H60L64 28H16Z" fill="#B57C4B" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <rect x="19" y="28" width="42" height="30" fill="#FFFFFF" stroke="#102D20" strokeWidth="1.75" />
          {/* Produce jars on shelf */}
          <rect x="25" y="36" width="10" height="12" rx="2" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.5" />
          <rect x="45" y="36" width="10" height="12" rx="2" fill="#71947B" stroke="#102D20" strokeWidth="1.5" />
          <path d="M23 48H57" stroke="#102D20" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case "verification":
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          <rect x="22" y="18" width="36" height="44" rx="4" fill="#FFFFFF" stroke="#102D20" strokeWidth="1.75" />
          <rect x="31" y="14" width="18" height="7" rx="2" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.5" />
          <path d="M30 33L34 37L43 28" stroke="#204B36" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 46H50M30 52H44" stroke="#71947B" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );

    case "empty":
    default:
      return (
        <svg {...baseProps}>
          <rect x="8" y="8" width="64" height="64" rx="8" fill="#F6F3EA" stroke="#D8D0C0" strokeWidth="1.5" />
          <path d="M22 36H58L54 56H26L22 36Z" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M19 36H61" stroke="#102D20" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M33 27C36 24 44 24 47 27" stroke="#71947B" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}
