import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Info,
  XCircle,
} from "lucide-react";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

interface StatusIndicatorProps {
  tone: StatusTone;
  label: string;
  size?: "sm" | "md";
}

const TONE_MAP: Record<
  StatusTone,
  {
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    classes:
      "bg-[#E6F1EA] text-[#14432C] border-[#A8CBB5]",
    Icon: CheckCircle2,
  },
  warning: {
    classes:
      "bg-[#FBF3E4] text-[#6E4716] border-[#E5C896]",
    Icon: Clock3,
  },
  danger: {
    classes:
      "bg-[#FCECEB] text-[#7F231E] border-[#E5B4B0]",
    Icon: XCircle,
  },
  info: {
    classes:
      "bg-[#EAF1F4] text-[#1B4659] border-[#B5CED9]",
    Icon: Info,
  },
  neutral: {
    classes:
      "bg-[#E7E0D2] text-[#102D20] border-[#B8AE9A]",
    Icon: AlertTriangle,
  },
};

export function StatusIndicator({
  tone,
  label,
  size = "sm",
}: StatusIndicatorProps) {
  const { classes, Icon } = TONE_MAP[tone];
  const padding =
    size === "md" ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-semibold leading-none ${classes} ${padding}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
