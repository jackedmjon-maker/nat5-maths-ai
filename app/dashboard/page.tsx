"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabaseBrowser";
import {
  DifficultyBadge,
  GlassCard,
  NeonProgress,
  ProgressRing,
  TactileButton,
  TopicIcon3D,
  clamp as clampLocal,
} from "@/components/dashboard-glass";

type UnitRow = { id: string; title: string };
type TopicRow = { id: string; unit_id: string };
type MasteryRow = { topic_id: string; mastery: number; difficulty: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

async function fetchUnits(): Promise<UnitRow[]> {
  let res = await supabase.from("units").select("id,title").order("sort_order", { ascending: true });
  if (res.error && String(res.error.message).includes("sort_order")) {
    res = await supabase.from("units").select("id,title").order("title", { ascending: true });
  }
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as UnitRow[];
}

async function fetchTopics(): Promise<TopicRow[]> {
  const res = await supabase.from("topics").select("id,unit_id");
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as TopicRow[];
}

async function fetchMastery(userId: string, topicIds: string[]): Promise<MasteryRow[]> {
  if (!topicIds.length) return [];
  const res = await supabase
    .from("topic_mastery")
    .select("topic_id,mastery,difficulty")
    .eq("user_id", userId)
    .in("topic_id", topicIds);

  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as MasteryRow[];
}

// Streak: uses progress_events if it exists; else 0 (no crashes)
async function fetchStreakDays(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("progress_events")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(365);

  if (error) return 0;

  const rows = (data ?? []) as { created_at: string }[];
  if (!rows.length) return 0;

  const uniqueDays = new Set<string>();
  for (const r of rows) {
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(
      2,
      "0"
    )}`;
    uniqueDays.add(key);
  }

  const today = new Date();
  const dayKey = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;

  const todayKey = dayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yKey = dayKey(yesterday);

  let endKey: string | null = null;
  if (uniqueDays.has(todayKey)) endKey = todayKey;
  else if (uniqueDays.has(yKey)) endKey = yKey;
  else return 0;

  let streak = 0;
  let cursor = new Date(endKey);
  while (true) {
    const key = dayKey(cursor);
    if (!uniqueDays.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function iconForUnitTitle(title: string) {
  const t = (title || "").toLowerCase();
  if (t.includes("surds") || t.includes("indices")) return "√";
  if (t.includes("percent")) return "%";
  if (t.includes("algebra")) return "x";
  if (t.includes("graph") || t.includes("line")) return "↗";
  if (t.includes("trig") || t.includes("bear")) return "△";
  if (t.includes("vector")) return "→";
  if (t.includes("stat")) return "∑";
  if (t.includes("geometry")) return "◻";
  return "∎";
}

export default function DashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState<string>("there");
  const [streak, setStreak] = useState<number>(0);

  const [units, setUnits] = useState<UnitRow[]>([]);
  const [topics, setTopics] = useState<TopicRow[]>([]);
  const [mastery, setMastery] = useState<MasteryRow[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const { data } = await supabase.auth.getUser();
        const user = data.user;
        if (!user) {
          router.push("/login");
          return;
        }

        const email = user.email ?? "";
        const fallback = email.includes("@") ? email.split("@")[0] : "there";
        setName(fallback);

        const [u, t] = await Promise.all([fetchUnits(), fetchTopics()]);
        const m = await fetchMastery(user.id, t.map((x) => x.id));
        const s = await fetchStreakDays(user.id);

        if (cancelled) return;

        setUnits(u);
        setTopics(t);
        setMastery(m);
        setStreak(s);
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const masteryByTopic = useMemo(() => {
    const map = new Map<string, { mastery: number; difficulty: number }>();
    for (const r of mastery) map.set(r.topic_id, { mastery: r.mastery ?? 0, difficulty: r.difficulty ?? 1 });
    return map;
  }, [mastery]);

  const unitStats = useMemo(() => {
    // topics grouped by unit
    const topicsByUnit = new Map<string, string[]>();
    for (const t of topics) {
      if (!topicsByUnit.has(t.unit_id)) topicsByUnit.set(t.unit_id, []);
      topicsByUnit.get(t.unit_id)!.push(t.id);
    }

    // compute avg mastery + avg difficulty per unit
    const out = new Map<string, { pct: number; diff: number }>();
    for (const u of units) {
      const ids = topicsByUnit.get(u.id) ?? [];
      if (!ids.length) {
        out.set(u.id, { pct: 0, diff: 1 });
        continue;
      }

      let totalM = 0;
      let totalD = 0;

      for (const id of ids) {
        const mr = masteryByTopic.get(id);
        totalM += mr?.mastery ?? 0;
        totalD += mr?.difficulty ?? 1;
      }

      out.set(u.id, {
        pct: clamp(Math.round(totalM / ids.length), 0, 100),
        diff: clamp(Math.round(totalD / ids.length), 1, 5),
      });
    }

    return out;
  }, [units, topics, masteryByTopic]);

  const overallPct = useMemo(() => {
    if (!topics.length) return 0;
    const total = topics.reduce((sum, t) => sum + (masteryByTopic.get(t.id)?.mastery ?? 0), 0);
    return clamp(Math.round(total / topics.length), 0, 100);
  }, [topics, masteryByTopic]);

  // Force a clean 3x2 grid feel: show first 6 units, rest below
  const topSixUnits = units.slice(0, 6);
  const remainingUnits = units.slice(6);

  return (
    <div className="min-h-screen">
      {/* Soft gradient background */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
      <div className="fixed inset-0 -z-10 opacity-70 [background:radial-gradient(1200px_circle_at_20%_10%,rgba(34,211,238,0.18),transparent_55%),radial-gradient(900px_circle_at_80%_20%,rgba(59,130,246,0.22),transparent_55%),radial-gradient(900px_circle_at_45%_85%,rgba(99,102,241,0.18),transparent_55%)]" />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),transparent)]" />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {/* Header / profile area */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-white/70 text-sm">Welcome back</div>
            <div className="text-white text-3xl font-semibold tracking-tight">
              {name}
            </div>
            <div className="mt-2 text-white/60 text-sm">
              Pick a unit. Keep the streak alive. Watch the ring fill.
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Streak */}
            <GlassCard className="px-5 py-4 w-full sm:w-[230px]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-white/60">Daily Streak</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <div className="text-2xl font-semibold text-white tabular-nums">
                      {loading ? "—" : streak}
                    </div>
                    <div className="text-sm text-white/60">days</div>
                  </div>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 backdrop-blur">
                  <span className="text-2xl">🔥</span>
                </div>
              </div>
              <div className="mt-3 text-xs text-white/55">
                {loading
                  ? "Checking…"
                  : streak === 0
                  ? "Do one Learn or Test today."
                  : "Good. Don’t break it."}
              </div>
            </GlassCard>

            {/* Master ring */}
            <GlassCard className="px-5 py-4">
              <div className="flex items-center gap-4">
                <ProgressRing value={overallPct} />
                <div>
                  <div className="text-xs text-white/60">Overall Progress</div>
                  <div className="mt-1 text-white font-semibold">
                    {overallPct}% mastered
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    Across all topics
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>

        {err && (
          <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {err}
          </div>
        )}

        {/* 3x2 grid of glass cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {topSixUnits.map((u) => {
            const stat = unitStats.get(u.id) ?? { pct: 0, diff: 1 };
            const icon = iconForUnitTitle(u.title);

            return (
              <GlassCard key={u.id} className="p-6">
                {/* Top row: icon + title + difficulty */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <TopicIcon3D label={icon} />
                    <div className="min-w-0">
                      <div className="text-white text-lg font-semibold tracking-tight truncate">
                        {u.title}
                      </div>
                      <div className="mt-1 text-xs text-white/55">
                        Unit progress
                      </div>
                    </div>
                  </div>

                  <DifficultyBadge level={stat.diff} />
                </div>

                {/* Progress system: % + neon bar */}
                <div className="mt-5 flex items-center justify-between">
                  <div className="text-sm text-white/65">Progress</div>
                  <div className="text-xl font-semibold text-white tabular-nums">
                    {stat.pct}%
                  </div>
                </div>

                <div className="mt-3">
                  <NeonProgress value={stat.pct} />
                </div>

                {/* Tactile button */}
                <div className="mt-6">
                  <TactileButton href={`/unit/${u.id}`}>Open Unit</TactileButton>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {/* If you have more than 6 units, show them below using same style */}
        {remainingUnits.length > 0 && (
          <div className="mt-8">
            <div className="mb-4 text-sm text-white/60">More units</div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {remainingUnits.map((u) => {
                const stat = unitStats.get(u.id) ?? { pct: 0, diff: 1 };
                const icon = iconForUnitTitle(u.title);

                return (
                  <GlassCard key={u.id} className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <TopicIcon3D label={icon} />
                        <div className="min-w-0">
                          <div className="text-white text-lg font-semibold tracking-tight truncate">
                            {u.title}
                          </div>
                          <div className="mt-1 text-xs text-white/55">Unit progress</div>
                        </div>
                      </div>
                      <DifficultyBadge level={stat.diff} />
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                      <div className="text-sm text-white/65">Progress</div>
                      <div className="text-xl font-semibold text-white tabular-nums">
                        {stat.pct}%
                      </div>
                    </div>

                    <div className="mt-3">
                      <NeonProgress value={stat.pct} />
                    </div>

                    <div className="mt-6">
                      <TactileButton href={`/unit/${u.id}`}>Open Unit</TactileButton>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}