"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { supabase } from "@/lib/supabaseBrowser";
import { GlassCard, ProgressRing, TopicIcon3D, TactileButton } from "@/components/dashboard-glass";

type TopicRow = { id: string; title: string; unit_id: string | null };
type UnitRow = { id: string; title: string };
type MasteryRow = { mastery: number; difficulty: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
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

export default function TopicOverviewPage() {
  const router = useRouter();
  const params = useParams<{ topicId: string }>();
  const topicId = params.topicId;

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [topic, setTopic] = useState<TopicRow | null>(null);
  const [unit, setUnit] = useState<UnitRow | null>(null);

  const [mastery, setMastery] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<number>(1);

  const icon = useMemo(() => iconForTopicTitle(topic?.title ?? ""), [topic?.title]);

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

        const tRes = await supabase
          .from("topics")
          .select("id,title,unit_id")
          .eq("id", topicId)
          .single();

        if (tRes.error) throw new Error(tRes.error.message);

        const top = tRes.data as TopicRow;

        // load unit title (for breadcrumbs)
        let unitRow: UnitRow | null = null;
        if (top.unit_id) {
          const uRes = await supabase.from("units").select("id,title").eq("id", top.unit_id).single();
          if (!uRes.error) unitRow = uRes.data as UnitRow;
        }

        // load mastery
        const mRes = await supabase
          .from("topic_mastery")
          .select("mastery,difficulty")
          .eq("user_id", user.id)
          .eq("topic_id", topicId)
          .maybeSingle();

        if (!cancelled) {
          setTopic(top);
          setUnit(unitRow);
          setMastery(clamp(mRes.data?.mastery ?? 0, 0, 100));
          setDifficulty(clamp(mRes.data?.difficulty ?? 1, 1, 5));
        }
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, topicId]);

  return (
    <div className="min-h-screen">
      {/* background */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
      <div className="fixed inset-0 -z-10 opacity-70 [background:radial-gradient(1200px_circle_at_20%_10%,rgba(34,211,238,0.18),transparent_55%),radial-gradient(900px_circle_at_80%_20%,rgba(59,130,246,0.22),transparent_55%),radial-gradient(900px_circle_at_45%_85%,rgba(99,102,241,0.18),transparent_55%)]" />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),transparent)]" />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {/* header */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-white/70 text-sm">Topic</div>
            <div className="mt-1 flex items-center gap-4">
              <TopicIcon3D label={icon} />
              <div className="min-w-0">
                <div className="text-white text-3xl font-semibold tracking-tight">
                  {loading ? "Loading…" : topic?.title ?? "Topic"}
                </div>
                <div className="mt-1 text-white/60 text-sm">
                  Choose Learn or Test — keep it moving.
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {unit?.id ? (
                <Link
                  href={`/unit/${unit.id}`}
                  className="inline-flex items-center rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/15"
                >
                  ← Back to unit
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/15"
                >
                  ← Dashboard
                </Link>
              )}
            </div>
          </div>

          {/* progress */}
          <GlassCard className="px-5 py-4">
            <div className="flex items-center gap-4">
              <ProgressRing value={mastery} />
              <div>
                <div className="text-xs text-white/60">Mastery</div>
                <div className="mt-1 text-white font-semibold">{mastery}%</div>
                <div className="mt-1 text-xs text-white/55">Difficulty: {difficulty}/5</div>
              </div>
            </div>
          </GlassCard>
        </div>

        {err && (
          <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {err}
          </div>
        )}

        {/* content */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* main actions */}
          <GlassCard className="lg:col-span-2 p-6">
            <div className="text-white font-semibold tracking-tight text-lg">Start here</div>
            <div className="mt-2 text-sm text-white/65">
              Learn is guided step-by-step. Test gives 5 questions.
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <TactileButton href={`/topic/${topicId}/learn`}>Learn</TactileButton>
              <TactileButton href={`/topic/${topicId}/test`}>Test</TactileButton>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">
              Tip: do <span className="text-white font-semibold">Learn</span> until it feels easy, then do{" "}
              <span className="text-white font-semibold">Test</span> immediately.
            </div>
          </GlassCard>

          {/* side panel */}
          <div className="space-y-5">
            <GlassCard className="p-6">
              <div className="text-white font-semibold">Your goal</div>
              <div className="mt-2 text-sm text-white/65">
                Get to <span className="text-white font-semibold">80% mastery</span> on this topic.
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/60">Current</div>
                <div className="mt-1 text-white font-semibold">{mastery}%</div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="text-white font-semibold">Short plan</div>
              <div className="mt-3 space-y-2 text-sm text-white/65">
                <div>• Learn for 3–5 minutes</div>
                <div>• Answer every question</div>
                <div>• Then do the 5-question test</div>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}