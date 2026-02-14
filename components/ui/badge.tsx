import React from "react";

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "blue" | "green";
  children: React.ReactNode;
}) {
  const map = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    green: "bg-green-50 text-green-700 border-green-100",
  } as const;

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${map[tone]}`}>
      {children}
    </span>
  );
}