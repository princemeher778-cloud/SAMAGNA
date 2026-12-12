interface InformationRowProps {
  label: string;
  value: string;
  mono?: boolean;
}

export function InformationRow({
  label,
  value,
  mono = false,
}: InformationRowProps) {
  return (
    <div className="flex flex-col justify-between gap-1 border-b border-warm-border py-2.5 last:border-b-0 sm:flex-row sm:items-center">
      <dt className="text-xs font-medium text-earth-600">{label}</dt>
      <dd
        className={`text-sm font-semibold text-forest-950 ${
          mono ? "font-mono tabular-nums" : "tabular-nums"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
