"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseBrowser";
import { AppShell } from "../../../components/app-shell";
import { Card, CardContent } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";

type Topic = { id: string; title: string; unit_id: string };

export default function TopicHubPage() {
  const router = useRouter();
  const pathname = usePathname();

  const topicId = useMemo(() => {
    const parts = (pathname ?? "").split("/").filter(Boolean);
    return parts[1] ?? "";
  }, [pathname]);

  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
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

      if (!topicId) {
        setErr("Missing topicId in URL.");
        setLoading(false);
        return;
      }

      const res = await supabase.from("topics").select("id,title,unit_id").eq("id", topicId).single();

      if (!alive) return;

      if (res.error) setErr(res.error.message);
      setTopic(res.data ?? null);
      setLoading(false);
    })();

    return () => {
      alive = false;
    };
  }, [router, topicId]);

  return (
    <AppShell
      title="Nat 5 Maths"
      subtitle={topic ? topic.title : "Topic"}
      right={
        <Button
          variant="secondary"
          onClick={() => (topic ? router.push(`/unit/${topic.unit_id}`) : router.push("/dashboard"))}
        >
          Back
        </Button>
      }
    >
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : err ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-red-600">{err}</div>
      ) : !topic ? (
        <div className="text-sm text-slate-500">Topic not found.</div>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(2,6,23,0.06)]">
            <div>
              <div className="text-lg font-semibold">{topic.title}</div>
              <div className="text-sm text-slate-500">Choose your mode.</div>
            </div>
            <Badge tone="blue">SQA-style practice</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="hover:shadow-[0_18px_40px_rgba(2,6,23,0.10)] transition">
              <CardContent className="pt-5 space-y-3">
                <div className="text-base font-semibold">Learn</div>
                <div className="text-sm text-slate-500">
                  AI teaches the topic using your admin-set content and examples.
                </div>
                <Link href={`/topic/${topicId}/learn`}>
                  <Button className="w-full">Start learning</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-[0_18px_40px_rgba(2,6,23,0.10)] transition">
              <CardContent className="pt-5 space-y-3">
                <div className="text-base font-semibold">Test</div>
                <div className="text-sm text-slate-500">
                  Generate 5 questions and submit answers for marking.
                </div>
                <Link href={`/topic/${topicId}/test`}>
                  <Button variant="secondary" className="w-full">Start test</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}