"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabaseBrowser";
import { AppShell } from "../../components/app-shell";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";

type Unit = { id: string; title: string; sort_order: number | null };
type Topic = { id: string; unit_id: string; title: string; sort_order: number | null };
type Progress = { topic_id: string; learn_steps_completed: number; test_completed: boolean };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function topicPercent(p?: Progress) {
  const steps = p?.learn_steps_completed ?? 0;
  const testDone = p?.test_completed ?? false;
  const pct = Math.min(80, steps * 10) + (testDone ? 20 : 0);
  return clamp(pct, 0, 100);
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setErr(null);
      setLoading(true);

      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;

      if (!userId) {
        setErr("Please log in.");
        setLoading(false);
        return;
      }

      const unitsRes = await supabase
        .from("units")
        .select("id,title,sort_order")
        .order("sort_order", { ascending: true })
        .order("title", { ascending: true });

      if (unitsRes.error) {
        setErr(unitsRes.error.message);
        setLoading(false);
        return;
      }

      // We still need topics (in the background) to calculate unit progress,
      // but we will NOT show them on the dashboard.
      const topicsRes = await supabase
        .from("topics")
        .select("id,unit_id,title,sort_order")
        .order("sort_order", { ascending: true })
        .order("title", { ascending: true });

      if (topicsRes.error) {
        setErr(topicsRes.error.message);
        setLoading(false);
        return;
      }

      const progRes = await supabase
        .from("topic_progress")
        .select("topic_id, learn_steps_completed, test_completed")
        .eq("user_id", userId);

      if (progRes.error) {
        setErr(progRes.error.message);
        setLoading(false);
        return;
      }

      setUnits(unitsRes.data ?? []);
      setTopics(topicsRes.data ?? []);
      setProgress((progRes.data ?? []) as Progress[]);
      setLoading(false);
    })();
  }, []);

  const progressByTopic = useMemo(() => {
    const map = new Map<string, Progress>();
    for (const p of progress) map.set(p.topic_id, p);
    return map;
  }, [progress]);

  const topicsByUnit = useMemo(() => {
    const map = new Map<string, Topic[]>();
    for (const t of topics) {
      const arr = map.get(t.unit_id) ?? [];
      arr.push(t);
      map.set(t.unit_id, arr);
    }
    return map;
  }, [topics]);

  function unitPercent(unitId: string) {
    const unitTopics = topicsByUnit.get(unitId) ?? [];
    if (unitTopics.length === 0) return 0;
    const pcts = unitTopics.map((t) => topicPercent(progressByTopic.get(t.id)));
    return Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    }

  return (
    <AppShell title="Dashboard" subtitle="Your learning progress">
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : err ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-red-600">
          {err}
        </div>
      ) : (
        <div className="mx-auto max-w-5xl grid gap-4">
          <Card>
            <CardContent className="pt-5">
              <div className="text-base font-semibold text-slate-900">Units</div>
              <div className="mt-1 text-sm text-slate-500">
                Click a unit to view topics. Your progress is shown per unit.
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            {units.map((u) => {
              const pct = unitPercent(u.id);
              const topicCount = (topicsByUnit.get(u.id) ?? []).length;

              return (
                <Link
                  key={u.id}
                  href={`/unit/${u.id}`}
                  className="block rounded-2xl border border-slate-200 bg-white p-5
                             shadow-[0_10px_30px_rgba(2,6,23,0.06)]
                             hover:shadow-[0_16px_40px_rgba(2,6,23,0.10)]
                             transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-slate-900">{u.title}</div>
                      <div className="mt-1 text-sm text-slate-500">{topicCount} topics</div>
                    </div>
                    <Badge tone="blue">{pct}%</Badge>
                  </div>

                  <div className="mt-4 h-2 w-full rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                  </div>

                  <div className="mt-2 text-xs text-slate-500">
                    Progress is based on learning steps + test completion across topics.
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}