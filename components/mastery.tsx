"use client";

import * as React from "react";

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function MasteryBar({
  mastery,
  className = "",
}: {
  mastery: number;
  className?: string;
}) {
  const value = clamp(mastery ?? 0, 0, 100);

  return (
    <div className={className}>
      {/* Outlined capsule track */}
      <div className="relative h-3 w-full rounded-full border border-slate-200 bg-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
        <div
          className="h-full rounded-full bg-blue-600 transition-[width] duration-500 ease-out"
          style={{ width: `${value}%` }}
        />
        {/* subtle gloss */}
        <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/40 to-transparent" />
      </div>
    </div>
  );
}

/** Optional: keep if other pages use it */
export function DifficultyBadge({ difficulty }: { difficulty: number }) {
  const d = clamp(difficulty ?? 1, 1, 5);
  const label =
    d <= 2 ? "Foundations" : d === 3 ? "Core" : d === 4 ? "Hard" : "Very hard";

  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white/70 px-2.5 py-1 text-xs text-slate-700">
      {label}
    </span>
  );
}