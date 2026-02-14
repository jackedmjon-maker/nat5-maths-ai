"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "../../../../components/app-shell";
import { Button } from "../../../../components/ui/button";
import { Badge } from "../../../../components/ui/badge";
import { supabase } from "../../../../lib/supabaseBrowser";

type Message = { role: "assistant" | "user"; content: string };

export default function LearnPage() {
  const router = useRouter();
  const pathname = usePathname();
  const topicId = useMemo(
    () => (pathname ?? "").split("/").filter(Boolean)[1] ?? "",
    [pathname]
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [token, setToken] = useState<string>("");
  const [learnRemaining, setLearnRemaining] = useState<number | null>(null);
  const [limitMsg, setLimitMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const t = data.session?.access_token ?? "";
      if (!t) {
        router.push("/login");
        return;
      }
      setToken(t);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshLimits(t: string) {
    const res = await fetch("/api/limits", {
      method: "GET",
      headers: { Authorization: `Bearer ${t}` },
    });
    const data = await res.json();
    if (!data?.error) {
      setLearnRemaining(data.remaining?.learn ?? null);
    }
  }

  useEffect(() => {
    if (!token) return;
    refreshLimits(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  async function startLesson() {
    if (!token) return;

    setErrMsg(null);
    setLimitMsg(null);
    setLoading(true);
    setMessages([]);

    const res = await fetch("/api/learn", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topicId, history: [] }),
    });

    const data = await res.json();

    if (res.status === 429) {
      setLimitMsg(data.error ?? "Daily limit reached.");
      setLearnRemaining(0);
      setLoading(false);
      return;
    }

    if (!res.ok) {
      setErrMsg(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    setMessages([{ role: "assistant", content: data.text ?? "No response" }]);
    setLearnRemaining((r) => (typeof r === "number" ? Math.max(0, r - 1) : r));
    setLoading(false);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    if (!token) return;
    if (learnRemaining === 0) {
      setLimitMsg("Daily limit reached. Please come back tomorrow.");
      return;
    }

    setErrMsg(null);
    setLimitMsg(null);

    const newMessages = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const res = await fetch("/api/learn", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topicId, history: newMessages }),
    });

    const data = await res.json();

    if (res.status === 429) {
      setLimitMsg(data.error ?? "Daily limit reached.");
      setLearnRemaining(0);
      setLoading(false);
      return;
    }

    if (!res.ok) {
      setErrMsg(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    setMessages([...newMessages, { role: "assistant", content: data.text ?? "No response" }]);
    setLearnRemaining((r) => (typeof r === "number" ? Math.max(0, r - 1) : r));
    setLoading(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  }

  const disabled = !messages.length || loading || learnRemaining === 0;

  return (
    <AppShell
      title="Learn"
      subtitle="Chat tutor mode"
      right={
        <Button variant="secondary" onClick={() => router.push(`/topic/${topicId}`)}>
          Back
        </Button>
      }
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-semibold text-slate-900">AI Tutor</div>
            <div className="text-sm text-slate-500">Enter = send • Shift+Enter = new line</div>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={learnRemaining === 0 ? "neutral" : "blue"}>
              {learnRemaining === null ? "Checking limits…" : `${learnRemaining} left today`}
            </Badge>
            <Button onClick={startLesson} disabled={loading || learnRemaining === 0}>
              {messages.length ? "Restart" : "Start"}
            </Button>
          </div>
        </div>

        {limitMsg ? (
          <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <div className="font-semibold">Daily limit reached</div>
            <div className="mt-1">{limitMsg}</div>
          </div>
        ) : null}

        {errMsg ? (
          <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-red-600">
            {errMsg}
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(2,6,23,0.06)]">
          <div ref={scrollRef} className="h-[60vh] overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="grid h-full place-items-center text-center">
                <div className="max-w-sm">
                  <div className="text-sm font-medium text-slate-900">No lesson started</div>
                  <div className="mt-1 text-sm text-slate-500">Click Start to begin.</div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={[
                        "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-wrap",
                        m.role === "user"
                          ? "bg-blue-600 text-white shadow-[0_10px_25px_rgba(37,99,235,0.20)]"
                          : "bg-slate-100 text-slate-900 border border-slate-200",
                      ].join(" ")}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}

                {loading ? (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl px-4 py-3 text-sm bg-slate-100 text-slate-600 border border-slate-200">
                      Thinking…
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>

          <div className="border-t border-slate-200 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={
                  learnRemaining === 0
                    ? "Daily limit reached…"
                    : messages.length
                    ? "Type your answer…"
                    : "Click Start to begin…"
                }
                disabled={disabled}
                rows={2}
                className="min-h-[44px] w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none
                           focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50 disabled:text-slate-400"
              />
              <Button
                onClick={() => sendMessage(input)}
                disabled={disabled || !input.trim()}
                className="shrink-0"
              >
                Send
              </Button>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
              <div>Enter = send • Shift+Enter = new line</div>
              <button
                className="underline"
                onClick={() => token && refreshLimits(token)}
                disabled={!token}
              >
                Refresh limits
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}