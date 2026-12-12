"use client";

import { useState } from "react";
import { PieChart } from "lucide-react";
import { COLLECTION_ANALYTICS_DATA } from "@/data/community";

export function CollectionAnalyticsChart() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const totalKg = COLLECTION_ANALYTICS_DATA.reduce(
    (sum, item) => sum + item.quantityKg,
    0,
  );

  const radius = 72;
  const circumference = 2 * Math.PI * radius;

  // Build SVG stroke-dasharray segments without mutation
  const segments = COLLECTION_ANALYTICS_DATA.reduce<
    Array<{
      id: string;
      name: string;
      quantityKg: number;
      color: string;
      percentage: number;
      dashArray: string;
      dashOffset: number;
    }>
  >((acc, slice) => {
    const previousFraction = acc.reduce(
      (sum, prev) => sum + prev.quantityKg / totalKg,
      0,
    );
    const fraction = slice.quantityKg / totalKg;
    const segmentLength = fraction * circumference;
    const dashOffset = -previousFraction * circumference;

    acc.push({
      ...slice,
      percentage: Math.round(fraction * 100),
      dashArray: `${segmentLength} ${circumference - segmentLength}`,
      dashOffset,
    });

    return acc;
  }, []);

  const activeSlice =
    segments.find((segment) => segment.id === hoveredId) ?? null;

  return (
    <section
      aria-labelledby="collection-analytics-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-sage-border/70 bg-white p-5 shadow-sm sm:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3 border-b border-warm-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="collection-analytics-heading"
                className="font-display text-xl font-semibold text-forest-950"
              >
                Collection Analytics
              </h2>
            </div>
            <p className="mt-1 text-sm text-earth-600">
              Produce-wise collection distribution (Demo Breakdown)
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-leaf-100 text-forest-800 ring-1 ring-sage-border">
            <PieChart className="h-4 w-4" />
          </span>
        </div>

        {/* SVG Donut Chart */}
        <div className="mt-6 flex flex-col items-center">
          <div className="relative flex h-52 w-52 items-center justify-center">
            <svg
              viewBox="0 0 200 200"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Donut chart showing produce-wise demo collection distribution"
            >
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#F2ECDF"
                strokeWidth="26"
              />
              {segments.map((segment) => {
                const isHovered = hoveredId === segment.id;
                return (
                  <circle
                    key={segment.id}
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth={isHovered ? 30 : 26}
                    strokeDasharray={segment.dashArray}
                    strokeDashoffset={segment.dashOffset}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredId(segment.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                );
              })}
            </svg>

            {/* Center Label */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-earth-600">
                {activeSlice ? activeSlice.name : "Total Demo"}
              </span>
              <span className="mt-0.5 font-display text-2xl font-semibold text-forest-950">
                {activeSlice
                  ? `${activeSlice.quantityKg} kg`
                  : `${totalKg.toLocaleString()} kg`}
              </span>
              <span className="text-[11px] font-medium text-leaf-700">
                {activeSlice ? `${activeSlice.percentage}% share` : "5 produces"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Legend with Quantities */}
      <div className="mt-6 space-y-2 border-t border-warm-border pt-4">
        {segments.map((segment) => {
          const isHovered = hoveredId === segment.id;
          return (
            <button
              key={segment.id}
              type="button"
              onMouseEnter={() => setHoveredId(segment.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() =>
                setHoveredId((prev) =>
                  prev === segment.id ? null : segment.id,
                )
              }
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                isHovered ? "bg-cream-50 ring-1 ring-warm-border" : "hover:bg-cream-50/70"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: segment.color }}
                  aria-hidden="true"
                />
                <span className="font-semibold text-forest-950">
                  {segment.name}
                </span>
              </span>
              <span className="flex items-center gap-3 font-mono text-earth-700">
                <span>{segment.quantityKg} kg</span>
                <span className="w-9 text-right text-leaf-700 font-semibold">
                  {segment.percentage}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
