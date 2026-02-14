"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { supabase } from "@/lib/supabaseBrowser";
import {
  GlassCard,
  NeonProgress,
  TactileButton,
  TopicIcon3D,
  ProgressRing,
} from "@/components/dashboard-glass";

type UnitRow = { id: string; title: string };
type TopicRow = { id: string; title: string; unit_id: string };
type MasteryRow = { topic_id: string; mastery: number; difficulty: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

async function fetchUnit(unitId: string): Promise<UnitRow> {
  const res = await supabase.from("units").select("id,title").eq("id", unitId).single();
  if (res.error) throw new Error(res.error.message);
  return res.data as UnitRow;
}

async function fetchTopicsForUnit(unitId: string): Promise<TopicRow[]> {
  let res = await supabase
    .from("topics")
    .select("id,title,unit_id")
    .eq("unit_id", unitId)
    .order("sort_order", { ascending: true });

  if (res.error && String(res.error.message).includes("sort_order")) {
    res = await supabase
      .from("topics")
      .select("id,title,unit_id")
      .eq("unit_id", unitId)
      .order("title", { ascending: true });
  }

  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as TopicRow[];
}

async function fetchMasteryForTopics(userId: string, topicIds: string[]): Promise<MasteryRow[]> {
  if (!topicIds.length) return [];
  const res = await supabase
    .from("topic_mastery")
    .select("topic_id,mastery,difficulty")
    .eq("user_id", userId)
    .in("topic_id", topicIds);

  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as MasteryRow[];
}

function iconForTopicTitle(title: string) {
  const t = (title || "").toLowerCase();
  if (t.includes("surds") || t.includes("square root")) return "√";
  if (t.includes("fraction")) return "½";
  if (t.includes("percent")) return "%";
  if (t.includes("equation") || t.includes("algebra")) return "x";
  if (t.includes("graph") || t.includes("line")) return "↗";
  if (t.includes("trig") || t.includes("sine") || t.includes("cos")) return "△";
  if (t.includes("vector")) return "→";
  if (t.includes("angle") || t.includes("shape")) return "◻";
  if (t.includes("stat") || t.includes("data")) return "∑";
  return "∎";
}

export default function UnitPage() {
  const router = useRouter();
  const params = useParams<{ unitId: string }>();
  const unitId = params.unitId;

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [unit, setUnit] = useState<UnitRow | null>(null);
  const [topics, setTopics] = useState<TopicRow[]>([]);
  const [mastery, setMastery] = useState<MasteryRow[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const { data } = await supabase.auth.getUser();
        const uid = data.user?.id ?? null;
        if (!uid) {
          router.push("/login");
          return;
        }
        if (cancelled) return;

        const u = await fetchUnit(unitId);
        const t = await fetchTopicsForUnit(unitId);
        const m = await fetchMasteryForTopics(uid, t.map((x) => x.id));

        if (cancelled) return;
        setUnit(u);
        setTopics(t);
        setMastery(m);
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, unitId]);

  const masteryByTopic = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of mastery) map.set(r.topic_id, r.mastery ?? 0);
    return map;
  }, [mastery]);

  const viewModels = useMemo(() => {
    return topics.map((t) => ({
      ...t,
      mastery: clamp(masteryByTopic.get(t.id) ?? 0, 0, 100),
    }));
  }, [topics, masteryByTopic]);

  const unitAvg = useMemo(() => {
    if (!viewModels.length) return 0;
    const total = viewModels.reduce((sum, t) => sum + t.mastery, 0);
    return clamp(Math.round(total / viewModels.length), 0, 100);
  }, [viewModels]);

  return (
    <div className="min-h-screen">
      {/* Same background as dashboard */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
      <div className="fixed inset-0 -z-10 opacity-70 [background:radial-gradient(1200px_circle_at_20%_10%,rgba(34,211,238,0.18),transparent_55%),radial-gradient(900px_circle_at_80%_20%,rgba(59,130,246,0.22),transparent_55%),radial-gradient(900px_circle_at_45%_85%,rgba(99,102,241,0.18),transparent_55%)]" />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),transparent)]" />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {/* Top row */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-white/70 text-sm">Unit</div>
            <div className="text-white text-3xl font-semibold tracking-tight">
              {unit?.title ?? "Loading…"}
            </div>
            <div className="mt-2 text-white/60 text-sm">
              Choose a topic. Learn, test, and climb the bar.
            </div>

            <div className="mt-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/15"
              >
                ← Back to dashboard
              </Link>
            </div>
          </div>

          {/* Unit progress ring */}
          <GlassCard className="px-5 py-4">
            <div className="flex items-center gap-4">
              <ProgressRing value={unitAvg} />
              <div>
                <div className="text-xs text-white/60">Unit Progress</div>
                <div className="mt-1 text-white font-semibold">{unitAvg}% mastered</div>
                <div className="mt-1 text-xs text-white/55">Across this unit</div>
              </div>
            </div>
          </GlassCard>
        </div>

        {err && (
          <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {err}
          </div>
        )}

        {/* Topics grid */}
        {loading ? (
          <div className="text-white/70 text-sm">Loading…</div>
        ) : viewModels.length === 0 ? (
          <div className="text-white/70 text-sm">No topics in this unit yet.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {viewModels.map((t) => {
              const icon = iconForTopicTitle(t.title);

              return (
                <GlassCard key={t.id} className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <TopicIcon3D label={icon} />
                      <div className="min-w-0">
                        <div className="text-white text-lg font-semibold tracking-tight line-clamp-2 min-h-[52px]">
                          {t.title}
                        </div>
                        <div className="mt-1 text-xs text-white/55">Topic mastery</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div className="text-sm text-white/65">Progress</div>
                    <div className="text-xl font-semibold text-white tabular-nums">
                      {t.mastery}%
                    </div>
                  </div>

                  <div className="mt-3">
                    <NeonProgress value={t.mastery} />
                  </div>

                  <div className="mt-6">
                    <TactileButton href={`/topic/${t.id}`}>Open Topic</TactileButton>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}