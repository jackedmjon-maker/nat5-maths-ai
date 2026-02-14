"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function NeonProgress({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));

  return (
    <div className={cn("w-full", className)}>
      <div className="relative h-3 w-full rounded-full border border-white/25 bg-white/10 backdrop-blur">
        {/* glow track */}
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_18px_rgba(59,130,246,0.35)]" />
        {/* fill */}
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 shadow-[0_0_18px_rgba(59,130,246,0.7)] transition-[width] duration-500 ease-out"
          style={{ width: `${v}%` }}
        />
        {/* glossy highlight */}
        <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/25 to-transparent" />
      </div>
    </div>
  );
}

export function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

export function DifficultyBadge({ level }: { level: number }) {
  const d = Math.max(1, Math.min(5, Math.round(level || 1)));
  const label =
    d <= 2 ? "Easy" : d === 3 ? "Medium" : d === 4 ? "Hard" : "Very Hard";

  return (
    <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur">
      {label}
    </span>
  );
}

export function ProgressRing({
  value,
  size = 58,
  stroke = 8,
}: {
  value: number;
  size?: number;
  stroke?: number;
}) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]">
        {/* track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={stroke}
        />
        {/* glow */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(59,130,246,0.35)"
          strokeWidth={stroke}
          className="blur-[1px]"
        />
        {/* progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-xs font-semibold text-white">{v}%</div>
      </div>
    </div>
  );
}

export function GlassCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl",
        "shadow-[0_18px_60px_rgba(2,6,23,0.35)]",
        "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_28px_90px_rgba(2,6,23,0.45)]",
        className
      )}
    >
      {/* subtle top accent */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400/70 via-blue-500/80 to-indigo-400/70" />
      {/* soft radial highlight */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-white/20 to-transparent blur-2xl" />
      {children}
    </div>
  );
}

export function TopicIcon3D({ label }: { label: string }) {
  // "3D-ish" icon puck (glass + depth). We render a symbol inside.
  return (
    <div className="relative h-12 w-12">
      <div className="absolute inset-0 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.35)]" />
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/18 to-transparent" />
      <div className="absolute inset-0 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]" />
      <div className="relative flex h-full w-full items-center justify-center text-white text-xl font-semibold">
        {label}
      </div>
    </div>
  );
}

export function TactileButton({
  children,
  href,
}: {
  children: React.ReactNode;
  href: string;
}) {
  return (
    <a
      href={href}
      className={[
        "inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold text-white",
        "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500",
        "shadow-[0_10px_25px_rgba(59,130,246,0.35)]",
        "transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-[0_18px_35px_rgba(59,130,246,0.45)]",
        "active:translate-y-0 active:shadow-[0_8px_18px_rgba(59,130,246,0.25)]",
        "focus:outline-none focus:ring-2 focus:ring-cyan-300/60",
      ].join(" ")}
    >
      {children}
    </a>
  );
}

export function GlassTopicCard({
  icon,
  title,
  masteryPct,
  href,
}: {
  icon: string;
  title: string;
  masteryPct: number;
  href: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(masteryPct || 0)));

  return (
    <GlassCard className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <TopicIcon3D label={icon} />
          <div className="min-w-0">
            <div className="text-white text-lg font-semibold tracking-tight line-clamp-2">
              {title}
            </div>
            <div className="mt-1 text-xs text-white/55">Topic mastery</div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <div className="text-sm text-white/65">Progress</div>
        <div className="text-xl font-semibold text-white tabular-nums">{pct}%</div>
      </div>

      <div className="mt-3">
        <NeonProgress value={pct} />
      </div>

      <div className="mt-6">
        <TactileButton href={href}>Open Topic</TactileButton>
      </div>
    </GlassCard>
  );
}