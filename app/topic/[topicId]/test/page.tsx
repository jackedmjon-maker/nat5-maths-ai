"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { supabase } from "@/lib/supabaseBrowser";
import { GlassCard, ProgressRing, TopicIcon3D } from "@/components/dashboard-glass";

type Q = { prompt: string };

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

export default function TestPage() {
  const router = useRouter();
  const params = useParams<{ topicId: string }>();
  const topicId = params.topicId;

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [topicTitle, setTopicTitle] = useState<string>("Test");
  const [mastery, setMastery] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<number>(1);

  const [questions, setQuestions] = useState<Q[]>([]);
  const [index, setIndex] = useState<number>(0);

  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [correctCount, setCorrectCount] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const icon = useMemo(() => iconForTopicTitle(topicTitle), [topicTitle]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [feedback, submitting]);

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

        const tRes = await supabase.from("topics").select("title").eq("id", topicId).single();
        if (tRes.error) throw new Error(tRes.error.message);

        if (!cancelled) setTopicTitle(tRes.data?.title ?? "Test");

        const mRes = await supabase
          .from("topic_mastery")
          .select("mastery,difficulty")
          .eq("user_id", user.id)
          .eq("topic_id", topicId)
          .maybeSingle();

        if (!cancelled && !mRes.error) {
          setMastery(mRes.data?.mastery ?? 0);
          setDifficulty(mRes.data?.difficulty ?? 1);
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

  async function startTest() {
    if (starting) return;
    setErr(null);
    setStarting(true);
    setFinished(false);
    setFeedback(null);
    setAnswer("");
    setCorrectCount(0);
    setIndex(0);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ topicId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to start test");

      const qs = (data?.questions ?? []).map((x: any) => ({ prompt: String(x?.prompt ?? x ?? "") })) as Q[];
      if (!qs.length) throw new Error("No questions returned from API.");

      setQuestions(qs);
      setFeedback(null);

      // optional mastery update returned by API
      if (Number.isFinite(data?.mastery)) setMastery(Number(data.mastery));
      if (Number.isFinite(data?.difficulty)) setDifficulty(Number(data.difficulty));
    } catch (e: any) {
      setErr(e?.message ?? "Something went wrong");
    } finally {
      setStarting(false);
    }
  }

  async function submitAnswer() {
    if (submitting) return;
    if (!questions.length) return;

    const trimmed = answer.trim();
    if (!trimmed) return;

    setErr(null);
    setSubmitting(true);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }

      // This expects your /api/test to support marking a specific question.
      const res = await fetch("/api/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topicId,
          questions,
          currentIndex: index,
          userAnswer: trimmed,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to mark answer");

      const fb = String(data?.feedback ?? "");
      const correct = Boolean(data?.correct);

      setFeedback(fb || (correct ? "Correct." : "Not quite."));
      if (correct) setCorrectCount((c) => c + 1);

      // update mastery if API returns it
      if (Number.isFinite(data?.mastery)) setMastery(Number(data.mastery));
      if (Number.isFinite(data?.difficulty)) setDifficulty(Number(data.difficulty));

      setAnswer("");

      const nextIndex = index + 1;
      if (nextIndex >= questions.length) {
        setFinished(true);
      } else {
        // move to next after short delay (still shows feedback)
        setTimeout(() => {
          setIndex(nextIndex);
          setFeedback(null);
        }, 700);
      }
    } catch (e: any) {
      setErr(e?.message ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitAnswer();
    }
  }

  const currentQ = questions[index]?.prompt ?? "";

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
            <div className="text-white/70 text-sm">Test</div>
            <div className="mt-1 flex items-center gap-4">
              <TopicIcon3D label={icon} />
              <div className="min-w-0">
                <div className="text-white text-3xl font-semibold tracking-tight">{topicTitle}</div>
                <div className="mt-1 text-white/60 text-sm">5 questions. Simple answers. Fast feedback.</div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/topic/${topicId}`}
                className="inline-flex items-center rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/15"
              >
                ← Back to topic
              </Link>
            </div>
          </div>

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

        {/* layout */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* main panel */}
          <GlassCard className="lg:col-span-2 p-0 overflow-hidden">
            <div className="px-6 py-5 border-b border-white/10">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-white font-semibold tracking-tight">Test session</div>
                  <div className="text-xs text-white/55">
                    Enter to submit • Shift+Enter new line
                  </div>
                </div>

                <button
                  onClick={() => void startTest()}
                  disabled={loading || starting}
                  className={[
                    "rounded-2xl px-4 py-2 text-sm font-semibold text-white",
                    "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500",
                    "shadow-[0_10px_25px_rgba(59,130,246,0.35)]",
                    "transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_35px_rgba(59,130,246,0.45)]",
                    "disabled:opacity-60 disabled:hover:translate-y-0",
                  ].join(" ")}
                >
                  {questions.length ? "Restart" : "Start test"}
                </button>
              </div>
            </div>

            <div className="px-6 py-5 space-y-4">
              {!questions.length ? (
                <div className="text-white/65 text-sm">
                  Click <span className="text-white font-semibold">Start test</span> to generate 5 questions.
                </div>
              ) : finished ? (
                <div className="space-y-4">
                  <div className="text-white text-lg font-semibold">Finished</div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                    <div className="text-xs text-white/60">Score</div>
                    <div className="mt-1 text-white text-3xl font-semibold tabular-nums">
                      {correctCount}/{questions.length}
                    </div>
                    <div className="mt-2 text-sm text-white/65">
                      Start another test to push mastery up.
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-white/70">
                      Question <span className="text-white font-semibold">{index + 1}</span> / {questions.length}
                    </div>
                    <div className="text-sm text-white/70">
                      Correct: <span className="text-white font-semibold tabular-nums">{correctCount}</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-white text-sm leading-relaxed">
                    {currentQ}
                  </div>

                  {feedback && (
                    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-sm text-white/85">
                      {feedback}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <textarea
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      onKeyDown={onKeyDown}
                      placeholder="Type your answer…"
                      className={[
                        "min-h-[46px] max-h-[120px] w-full resize-none rounded-2xl",
                        "border border-white/15 bg-white/10 text-white placeholder:text-white/40",
                        "px-4 py-3 text-sm backdrop-blur outline-none",
                        "focus:ring-2 focus:ring-cyan-300/40",
                      ].join(" ")}
                      disabled={submitting}
                    />
                    <button
                      onClick={() => void submitAnswer()}
                      disabled={submitting || answer.trim().length === 0}
                      className={[
                        "w-[140px] rounded-2xl px-4 py-3 text-sm font-semibold text-white",
                        "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500",
                        "shadow-[0_10px_25px_rgba(59,130,246,0.35)]",
                        "transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_35px_rgba(59,130,246,0.45)]",
                        "disabled:opacity-50 disabled:hover:translate-y-0",
                      ].join(" ")}
                    >
                      {submitting ? "Marking…" : "Submit"}
                    </button>
                  </div>

                  <div ref={bottomRef} />
                </>
              )}
            </div>
          </GlassCard>

          {/* side panel */}
          <div className="space-y-5">
            <GlassCard className="p-6">
              <div className="text-white font-semibold">How this works</div>
              <div className="mt-3 space-y-2 text-sm text-white/65">
                <div>• You get 5 questions</div>
                <div>• Enter submits your answer</div>
                <div>• You get instant feedback</div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="text-white font-semibold">Best strategy</div>
              <div className="mt-3 text-sm text-white/65">
                If you get stuck, go back to <span className="text-white font-semibold">Learn</span> for 2 minutes,
                then restart the test.
              </div>

              <div className="mt-4">
                <Link
                  href={`/topic/${topicId}/learn`}
                  className="inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold text-white border border-white/15 bg-white/10 backdrop-blur transition hover:bg-white/15"
                >
                  Go to Learn
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}