"use client";

import type { CollectionTransparencyRecord } from "@/types/public-transparency";

interface CollectionTrendChartProps {
  records: CollectionTransparencyRecord[];
}

export function CollectionTrendChart({ records }: CollectionTrendChartProps) {
  // Aggregate by reporting period in chronological order
  const orderedPeriods = [
    "Q2 2026 (Apr–Jun)",
    "Q3 2026 (Jul–Sep)",
    "Q4 2026 (Oct–Dec)",
  ] as const;

  const series = orderedPeriods.map((period) => {
    const qty = records
      .filter((r) => r.reportingPeriod === period)
      .reduce((sum, r) => sum + r.aggregatedQuantityKg, 0);
    return { period, shortLabel: period.split(" ")[0] + " 2026", qty };
  });

  const maxQty = Math.max(...series.map((s) => s.qty), 100);

  return (
    <div className="rounded-2xl border border-sage-border/70 bg-cream-50/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-950">
            Collection Trend by Reporting Period
          </h3>
          <p className="text-xs text-earth-600">
            Aggregated produce volume (kg) for active filter selection
          </p>
        </div>
        <span className="rounded-md bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-leaf-700 ring-1 ring-warm-border">
          DEMO DATA
        </span>
      </div>

      <div className="mt-5">
        <svg
          viewBox="0 0 420 185"
          className="h-48 w-full"
          role="img"
          aria-label="Bar chart showing demo aggregated collection quantities by quarter"
        >
          {/* Horizontal gridlines */}
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 145 - ratio * 110;
            return (
              <line
                key={ratio}
                x1="36"
                x2="400"
                y1={y}
                y2={y}
                stroke="#E3DBCC"
                strokeDasharray="3 3"
              />
            );
          })}
          <line x1="36" x2="400" y1="145" y2="145" stroke="#CBD5CD" />

          {series.map((item, index) => {
            const barWidth = 64;
            const slot = 120;
            const x = 64 + index * slot;
            const barHeight = Math.max(4, (item.qty / maxQty) * 110);
            const y = 145 - barHeight;

            return (
              <g key={item.period}>
                <rect
                  x={x}
                  y={item.qty === 0 ? 142 : y}
                  width={barWidth}
                  height={item.qty === 0 ? 3 : barHeight}
                  rx="8"
                  fill={index === series.length - 1 ? "#123322" : "#2D6A4F"}
                />
                <text
                  x={x + barWidth / 2}
                  y={item.qty === 0 ? 136 : y - 7}
                  textAnchor="middle"
                  className="fill-forest-950 font-mono text-[11px] font-semibold"
                >
                  {item.qty.toLocaleString()} kg
                </text>
                <text
                  x={x + barWidth / 2}
                  y="167"
                  textAnchor="middle"
                  className="fill-earth-700 text-[11px] font-semibold"
                >
                  {item.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface SparklineTrendProps {
  values: number[];
  label: string;
}

export function SparklineTrend({ values, label }: SparklineTrendProps) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);

  const points = values
    .map((val, idx) => {
      const x = (idx / Math.max(values.length - 1, 1)) * 84 + 4;
      const y = 26 - ((val - min) / range) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox="0 0 92 32"
      className="h-7 w-24"
      role="img"
      aria-label={`Historical price trend for ${label}`}
    >
      <polyline
        fill="none"
        stroke="#2D6A4F"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

interface QualityTrendChartProps {
  records: CollectionTransparencyRecord[];
}

export function QualityTrendChart({ records }: QualityTrendChartProps) {
  const orderedPeriods = [
    "Q2 2026 (Apr–Jun)",
    "Q3 2026 (Jul–Sep)",
    "Q4 2026 (Oct–Dec)",
  ] as const;

  const series = orderedPeriods.map((period) => {
    const subset = records.filter((r) => r.reportingPeriod === period);
    const accepted = subset.reduce((s, r) => s + r.acceptedQuantityKg, 0);
    const rejected = subset.reduce((s, r) => s + r.rejectedQuantityKg, 0);
    return {
      period,
      shortLabel: period.split(" ")[0] + " 2026",
      accepted,
      rejected,
    };
  });

  const maxTotal = Math.max(
    ...series.map((s) => s.accepted + s.rejected),
    100,
  );

  return (
    <div className="rounded-2xl border border-sage-border/70 bg-cream-50/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-950">
            Quality Inspection Trend (Accepted vs. Rejected)
          </h3>
          <p className="text-xs text-earth-600">
            Aggregated inspected batch outcomes across quarters
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-forest-950">
            <span className="h-2.5 w-2.5 rounded-sm bg-leaf-600" />
            Accepted
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-900">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            Rejected
          </span>
          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] text-leaf-700 ring-1 ring-warm-border">
            DEMO DATA
          </span>
        </div>
      </div>

      <div className="mt-4">
        <svg
          viewBox="0 0 420 185"
          className="h-48 w-full"
          role="img"
          aria-label="Bar chart showing demo accepted versus rejected quantities by quarter"
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 145 - ratio * 110;
            return (
              <line
                key={ratio}
                x1="32"
                x2="400"
                y1={y}
                y2={y}
                stroke="#E3DBCC"
                strokeDasharray="3 3"
              />
            );
          })}
          <line x1="32" x2="400" y1="145" y2="145" stroke="#CBD5CD" />

          {series.map((item, index) => {
            const slot = 120;
            const xBase = 56 + index * slot;
            const accH = Math.max(3, (item.accepted / maxTotal) * 110);
            const rejH = Math.max(3, (item.rejected / maxTotal) * 110);

            return (
              <g key={item.period}>
                <rect
                  x={xBase}
                  y={item.accepted === 0 ? 142 : 145 - accH}
                  width="32"
                  height={item.accepted === 0 ? 3 : accH}
                  rx="6"
                  fill="#2D6A4F"
                />
                <rect
                  x={xBase + 38}
                  y={item.rejected === 0 ? 142 : 145 - rejH}
                  width="32"
                  height={item.rejected === 0 ? 3 : rejH}
                  rx="6"
                  fill="#D97706"
                />
                <text
                  x={xBase + 16}
                  y={item.accepted === 0 ? 136 : 145 - accH - 6}
                  textAnchor="middle"
                  className="fill-forest-950 font-mono text-[10px] font-semibold"
                >
                  {item.accepted}
                </text>
                <text
                  x={xBase + 54}
                  y={item.rejected === 0 ? 136 : 145 - rejH - 6}
                  textAnchor="middle"
                  className="fill-amber-900 font-mono text-[10px] font-semibold"
                >
                  {item.rejected}
                </text>
                <text
                  x={xBase + 35}
                  y="167"
                  textAnchor="middle"
                  className="fill-earth-700 text-[11px] font-semibold"
                >
                  {item.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
