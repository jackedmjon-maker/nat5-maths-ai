"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseBrowser";
import { AppShell } from "../../../components/app-shell";
import { Card, CardContent } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";

type Unit = { id: string; title: string };
type Topic = { id: string; title: string; order_index: number };

export default function UnitTopicsPage() {
  const router = useRouter();
  const pathname = usePathname();

  const unitId = useMemo(() => {
    const parts = (pathname ?? "").split("/").filter(Boolean);
    return parts[1] ?? "";
  }, [pathname]);

  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      setErr(null);
      setLoading(true);

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }

      if (!unitId) {
        setErr("Missing unitId in URL.");
        setLoading(false);
        return;
      }

      const unitRes = await supabase.from("units").select("id,title").eq("id", unitId).single();
      const topicsRes = await supabase
        .from("topics")
        .select("id,title,order_index")
        .eq("unit_id", unitId)
        .order("order_index", { ascending: true });

      if (!alive) return;

      if (unitRes.error) setErr(unitRes.error.message);
      setUnit(unitRes.data ?? null);

      if (topicsRes.error) setErr((prev) => prev ?? topicsRes.error!.message);
      setTopics(topicsRes.data ?? []);

      setLoading(false);
    })();

    return () => {
      alive = false;
    };
  }, [router, unitId]);

  return (
    <AppShell
      title="Nat 5 Maths"
      subtitle={unit ? unit.title : "Unit"}
      right={<Button variant="secondary" onClick={() => router.push("/dashboard")}>Back</Button>}
    >
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : err ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-red-600">{err}</div>
      ) : !unit ? (
        <div className="text-sm text-slate-500">Unit not found.</div>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(2,6,23,0.06)]">
            <div>
              <div className="text-lg font-semibold">{unit.title}</div>
              <div className="text-sm text-slate-500">Choose a topic to Learn or Test.</div>
            </div>
            <Badge tone="blue">{topics.length} topics</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((t) => (
              <Link key={t.id} href={`/topic/${t.id}`} className="group">
                <Card className="transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(2,6,23,0.10)]">
                  <CardContent className="pt-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-base font-semibold">{t.title}</div>
                        <div className="mt-1 text-sm text-slate-500">Open topic →</div>
                      </div>
                      <div className="h-9 w-9 rounded-xl bg-slate-100 border border-slate-200 grid place-items-center text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-700 group-hover:border-blue-100">
                        →
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}

            {topics.length === 0 ? (
              <div className="text-sm text-slate-500">No topics yet (admin needs to add them).</div>
            ) : null}
          </div>
        </div>
      )}
    </AppShell>
  );
}