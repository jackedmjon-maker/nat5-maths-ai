"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { supabase } from "@/lib/supabaseBrowser";
import { GlassCard, ProgressRing, TopicIcon3D } from "@/components/dashboard-glass";

type ChatMsg = { role: "user" | "assistant"; content: string };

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

export default function LearnPage() {
  const router = useRouter();
  const params = useParams<{ topicId: string }>();
  const topicId = params.topicId;

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [topicTitle, setTopicTitle] = useState<string>("Learning");
  const [mastery, setMastery] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<number>(1);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const icon = useMemo(() => iconForTopicTitle(topicTitle), [topicTitle]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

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

        // Topic title (for header)
        const topicRes = await supabase.from("topics").select("title").eq("id", topicId).single();
        if (topicRes.error) throw new Error(topicRes.error.message);

        if (cancelled) return;
        setTopicTitle(topicRes.data?.title ?? "Learning");

        // Optional: load current mastery/difficulty for display (will be updated by API response too)
        const masteryRes = await supabase
          .from("topic_mastery")
          .select("mastery,difficulty")
          .eq("user_id", user.id)
          .eq("topic_id", topicId)
          .maybeSingle();

        if (!cancelled && !masteryRes.error) {
          setMastery(masteryRes.data?.mastery ?? 0);
          setDifficulty(masteryRes.data?.difficulty ?? 1);
        }

        // Start with empty messages; first API call will generate the first assistant message
        setMessages([]);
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

  async function callLearn(nextHistory: ChatMsg[]) {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch("/api/learn", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        topicId,
        history: nextHistory,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.error ?? "Learn failed");
    }

    const text = String(data?.text ?? "").trim();
    const newMastery = Number.isFinite(data?.mastery) ? Number(data.mastery) : mastery;
    const newDifficulty = Number.isFinite(data?.difficulty) ? Number(data.difficulty) : difficulty;

    setMastery(newMastery);
    setDifficulty(newDifficulty);

    return text;
  }

  async function startLesson() {
    if (sending) return;
    setErr(null);
    setSending(true);

    try {
      const assistantText = await callLearn([]);
      setMessages([{ role: "assistant", content: assistantText }]);
    } catch (e: any) {
      setErr(e?.message ?? "Something went wrong");
    } finally {
      setSending(false);
    }
  }

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setErr(null);
    setSending(true);
    setInput("");

    const nextHistory: ChatMsg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextHistory);

    try {
      const assistantText = await callLearn(nextHistory);
      setMessages((prev) => [...prev, { role: "assistant", content: assistantText }]);
    } catch (e: any) {
      setErr(e?.message ?? "Something went wrong");
      // put input back if it failed (nice UX)
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter makes a new line
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="min-h-screen">
      {/* Same background as dashboard */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
      <div className="fixed inset-0 -z-10 opacity-70 [background:radial-gradient(1200px_circle_at_20%_10%,rgba(34,211,238,0.18),transparent_55%),radial-gradient(900px_circle_at_80%_20%,rgba(59,130,246,0.22),transparent_55%),radial-gradient(900px_circle_at_45%_85%,rgba(99,102,241,0.18),transparent_55%)]" />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),transparent)]" />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {/* Header row */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-white/70 text-sm">Learning</div>
            <div className="mt-1 flex items-center gap-4">
              <TopicIcon3D label={icon} />
              <div className="min-w-0">
                <div className="text-white text-3xl font-semibold tracking-tight">
                  {topicTitle}
                </div>
                <div className="mt-1 text-white/60 text-sm">
                  Keep it simple. One step at a time.
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <Link
                href={`/topic/${topicId}`}
                className="inline-flex items-center rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur transition hover:bg-white/15"
              >
                ← Back to topic
              </Link>

              <Link
                href={`/unit`}
                className="hidden"
              >
                {/* intentionally empty; keep if you later add unit nav */}
              </Link>
            </div>
          </div>

          {/* Mastery ring */}
          <GlassCard className="px-5 py-4">
            <div className="flex items-center gap-4">
              <ProgressRing value={mastery} />
              <div>
                <div className="text-xs text-white/60">Mastery</div>
                <div className="mt-1 text-white font-semibold">{mastery}%</div>
                <div className="mt-1 text-xs text-white/55">
                  Difficulty: {difficulty}/5
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {err && (
          <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {err}
          </div>
        )}

        {/* Chat + input layout */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left: chat */}
          <GlassCard className="lg:col-span-2 p-0 overflow-hidden">
            <div className="px-6 py-5 border-b border-white/10">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-white font-semibold tracking-tight">Tutor chat</div>
                  <div className="text-xs text-white/55">
                    Enter to send • Shift+Enter for new line
                  </div>
                </div>

                {messages.length === 0 && !loading && (
                  <button
                    onClick={() => void startLesson()}
                    disabled={sending}
                    className={[
                      "rounded-2xl px-4 py-2 text-sm font-semibold text-white",
                      "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500",
                      "shadow-[0_10px_25px_rgba(59,130,246,0.35)]",
                      "transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_35px_rgba(59,130,246,0.45)]",
                      "disabled:opacity-60 disabled:hover:translate-y-0",
                    ].join(" ")}
                  >
                    Start lesson
                  </button>
                )}
              </div>
            </div>

            <div className="h-[540px] overflow-y-auto px-6 py-5 space-y-3">
              {loading ? (
                <div className="text-white/70 text-sm">Loading…</div>
              ) : messages.length === 0 ? (
                <div className="text-white/65 text-sm">
                  Click <span className="text-white font-semibold">Start lesson</span> to begin.
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={[
                      "max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                      m.role === "assistant"
                        ? "bg-white/10 border border-white/10 text-white"
                        : "ml-auto bg-gradient-to-r from-cyan-400/20 via-blue-500/20 to-indigo-500/20 border border-white/10 text-white",
                    ].join(" ")}
                  >
                    {m.content}
                  </div>
                ))
              )}

              {sending && (
                <div className="max-w-[92%] rounded-2xl px-4 py-3 text-sm bg-white/10 border border-white/10 text-white/80">
                  Thinking…
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="border-t border-white/10 px-6 py-4">
              <div className="flex gap-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Type your answer…"
                  className={[
                    "min-h-[46px] max-h-[120px] w-full resize-none rounded-2xl",
                    "border border-white/15 bg-white/10 text-white placeholder:text-white/40",
                    "px-4 py-3 text-sm backdrop-blur outline-none",
                    "focus:ring-2 focus:ring-cyan-300/40",
                  ].join(" ")}
                  disabled={loading || sending}
                />

                <button
                  onClick={() => void sendMessage()}
                  disabled={loading || sending || input.trim().length === 0}
                  className={[
                    "w-[120px] rounded-2xl px-4 py-3 text-sm font-semibold text-white",
                    "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500",
                    "shadow-[0_10px_25px_rgba(59,130,246,0.35)]",
                    "transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_35px_rgba(59,130,246,0.45)]",
                    "disabled:opacity-50 disabled:hover:translate-y-0",
                  ].join(" ")}
                >
                  Send
                </button>
              </div>
            </div>
          </GlassCard>

          {/* Right: “Addictive” side panel */}
          <div className="space-y-5">
            <GlassCard className="p-6">
              <div className="text-white font-semibold">How to use this</div>
              <div className="mt-2 text-sm text-white/65 space-y-2">
                <div>1) Read the tutor message.</div>
                <div>2) Answer the one question.</div>
                <div>3) Keep going until it clicks.</div>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <div className="text-white font-semibold">Quick actions</div>
              <div className="mt-4 grid gap-3">
                <Link
                  href={`/topic/${topicId}/test`}
                  className="inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold text-white border border-white/15 bg-white/10 backdrop-blur transition hover:bg-white/15"
                >
                  Take a test
                </Link>

                <Link
                  href={`/topic/${topicId}`}
                  className="inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold text-white border border-white/15 bg-white/10 backdrop-blur transition hover:bg-white/15"
                >
                  Topic overview
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}