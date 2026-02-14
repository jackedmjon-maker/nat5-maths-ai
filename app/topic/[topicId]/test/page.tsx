"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "../../../../components/app-shell";
import { Button } from "../../../../components/ui/button";
import { Card, CardContent } from "../../../../components/ui/card";
import { Input } from "../../../../components/ui/input";
import { Badge } from "../../../../components/ui/badge";
import { supabase } from "../../../../lib/supabaseBrowser";

type Q = {
  id: string;
  question: string;
  answer_type: "number" | "algebra" | "text";
  mark_scheme: string;
  final_answer: string;
};

export default function TestPage() {
  const router = useRouter();
  const pathname = usePathname();
  const topicId = useMemo(() => (pathname ?? "").split("/").filter(Boolean)[1] ?? "", [pathname]);

  const [token, setToken] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const [questions, setQuestions] = useState<Q[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<any>(null);

  const [err, setErr] = useState<string | null>(null);
  const [limitMsg, setLimitMsg] = useState<string | null>(null);
  const [testsRemaining, setTestsRemaining] = useState<number | null>(null);

  async function refreshLimits(t: string) {
    const res = await fetch("/api/limits", {
      method: "GET",
      headers: { Authorization: `Bearer ${t}` },
    });
    const data = await res.json();
    if (!data?.error) {
      setTestsRemaining(data.remaining?.test_generate ?? null);
    }
  }

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const t = data.session?.access_token ?? "";
      if (!t) {
        router.push("/login");
        return;
      }
      setToken(t);
      await refreshLimits(t);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generate() {
    if (!token) return;
    if (testsRemaining === 0) {
      setLimitMsg("Daily test limit reached. Please come back tomorrow.");
      return;
    }

    setErr(null);
    setLimitMsg(null);
    setResults(null);
    setLoading(true);

    const res = await fetch("/api/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topicId, mode: "generate" }),
    });

    const data = await res.json();

    if (res.status === 429) {
      setLimitMsg(data.error ?? "Daily test limit reached.");
      setTestsRemaining(0);
      setLoading(false);
      return;
    }

    if (!res.ok) {
      setErr(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    setQuestions(data.questions);
    setAnswers({});
    setTestsRemaining((r) => (typeof r === "number" ? Math.max(0, r - 1) : r));
    setLoading(false);
  }

  async function mark() {
    if (!token) return;
    if (!questions) return;

    setErr(null);
    setLimitMsg(null);
    setLoading(true);

    const payloadAnswers = questions.map((q) => ({ id: q.id, answer: answers[q.id] ?? "" }));

    const res = await fetch("/api/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topicId, mode: "mark", questions, answers: payloadAnswers }),
    });

    const data = await res.json();

    if (!res.ok) {
      setErr(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    setResults(data);
    setLoading(false);
  }

  return (
    <AppShell
      title="Test"
      subtitle="5 questions + marking"
      right={
        <Button variant="secondary" onClick={() => router.push(`/topic/${topicId}`)}>
          Back
        </Button>
      }
    >
      <div className="mx-auto max-w-3xl grid gap-4">
        <Card>
          <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-base font-semibold">Generate 5 questions</div>
              <div className="text-sm text-slate-500">Answer them, then submit for marking.</div>
            </div>

            <div className="flex items-center gap-2">
              <Badge tone={testsRemaining === 0 ? "neutral" : "blue"}>
                {testsRemaining === null ? "Checking limits…" : `${testsRemaining} left today`}
              </Badge>

              <Button onClick={generate} disabled={loading || testsRemaining === 0}>
                {loading ? "Working…" : "Generate"}
              </Button>

              <Button variant="secondary" onClick={mark} disabled={loading || !questions}>
                Mark
              </Button>
            </div>
          </CardContent>
        </Card>

        {limitMsg ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <div className="font-semibold">Daily limit reached</div>
            <div className="mt-1">{limitMsg}</div>
            <button
              className="mt-2 text-xs underline text-slate-500"
              onClick={() => token && refreshLimits(token)}
              disabled={!token}
            >
              Refresh limits
            </button>
          </div>
        ) : null}

        {err ? <div className="text-sm text-red-600">{err}</div> : null}

        {questions ? (
          <div className="grid gap-4">
            {questions.map((q, idx) => (
              <Card key={q.id}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold">Question {idx + 1}</div>
                    <Badge tone="blue">{q.answer_type}</Badge>
                  </div>

                  <div className="text-sm text-slate-900 whitespace-pre-wrap">{q.question}</div>

                  <Input
                    value={answers[q.id] ?? ""}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Your answer…"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        {results ? (
          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="text-base font-semibold">
                Score: {results.total_score} / {results.max_total}
              </div>

              <div className="grid gap-3">
                {results.results?.map((r: any) => (
                  <div key={r.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold">{r.id}</div>
                      <Badge tone={r.correct ? "green" : "neutral"}>
                        {r.correct ? "Correct" : "Incorrect"}
                      </Badge>
                    </div>
                    <div className="mt-2 text-sm text-slate-700">{r.feedback}</div>
                    {r.model_working ? (
                      <pre className="mt-2 whitespace-pre-wrap text-xs text-slate-600">
                        {r.model_working}
                      </pre>
                    ) : null}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}