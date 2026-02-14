"use client";

import { Button } from "./ui/button";

export function AppShell({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-blue-600 shadow-[0_12px_30px_rgba(37,99,235,0.25)]" />
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold text-slate-900">{title}</h1>
                {subtitle ? <p className="truncate text-xs text-slate-500">{subtitle}</p> : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {right}
            <Button
              variant="ghost"
              onClick={() => (window.location.href = "/dashboard")}
              className="hidden sm:inline-flex"
            >
              Student
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}