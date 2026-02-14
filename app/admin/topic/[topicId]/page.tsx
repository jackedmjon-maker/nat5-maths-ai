"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseBrowser";
import { getMyRole } from "../../../../lib/auth";

import { AppShell } from "../../../../components/app-shell";
import { Card, CardContent } from "../../../../components/ui/card";
import { Button } from "../../../../components/ui/button";
import { Textarea } from "../../../../components/ui/textarea";
import { Badge } from "../../../../components/ui/badge";

type Topic = { id: string; title: string; unit_id: string };

export default function AdminTopicContentPage() {
  const router = useRouter();
  const pathname = usePathname();

  // /admin/topic/<topicId>
  const topicId = useMemo(() => {
    const parts = (pathname ?? "").split("/").filter(Boolean);
    return parts[2] ?? "";
  }, [pathname]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [topic, setTopic] = useState<Topic | null>(null);
  const [content, setContent] = useState("");

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function guardAdmin() {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      router.replace("/login");
      return false;
    }
    const role = await getMyRole();
    if (role !== "admin") {
      router.replace("/dashboard");
      return false;
    }
    return true;
  }

  async function load() {
    setErr(null);
    setMsg(null);
    setLoading(true);

    const ok = await guardAdmin();
    if (!ok) return;

    if (!topicId) {
      setErr("Missing topicId in URL.");
      setLoading(false);
      return;
    }

    const topicRes = await supabase
      .from("topics")
      .select("id,title,unit_id")
      .eq("id", topicId)
      .single();

    if (topicRes.error) {
      setErr(topicRes.error.message);
      setLoading(false);
      return;
    }

    setTopic(topicRes.data);

    // Ensure row exists
    const up = await supabase.from("topic_content").upsert({ topic_id: topicId });
    if (up.error) {
      setErr(up.error.message);
      setLoading(false);
      return;
    }

    // Load single content field (fallback if not present)
    const contentRes = await supabase
      .from("topic_content")
      .select("content_md, learn_content_md, examples_md, common_mistakes_md")
      .eq("topic_id", topicId)
      .maybeSingle();

    if (contentRes.error) {
      setErr(contentRes.error.message);
      setLoading(false);
      return;
    }

    const row = contentRes.data;
    const fallback =
      [
        row?.learn_content_md ? `LEARN NOTES:\n${row.learn_content_md}` : "",
        row?.examples_md ? `WORKED EXAMPLES:\n${row.examples_md}` : "",
        row?.common_mistakes_md ? `COMMON MISTAKES:\n${row.common_mistakes_md}` : "",
      ]
        .filter(Boolean)
        .join("\n\n") || "";

    setContent((row?.content_md ?? "").trim() ? (row!.content_md as string) : fallback);

    setLoading(false);
  }

  async function save() {
    if (!topicId) return;

    setErr(null);
    setMsg(null);
    setSaving(true);

    const { error } = await supabase
      .from("topic_content")
      .update({ content_md: content })
      .eq("topic_id", topicId);

    if (error) setErr(error.message);
    else setMsg("Saved.");

    setSaving(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId]);

  return (
    <AppShell
      title="Admin"
      subtitle="Edit AI materials"
      right={
        <Button
          variant="secondary"
          onClick={() => (topic ? router.push(`/admin/units/${topic.unit_id}`) : router.push("/admin/units"))}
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(2,6,23,0.06)]">
            <div>
              <div className="text-lg font-semibold">AI content: {topic.title}</div>
              <div className="text-sm text-slate-500">
                Keep it simple. The AI uses this to teach + generate questions.
              </div>
            </div>
            <Badge tone="blue">One box</Badge>
          </div>

          {msg ? <div className="text-sm text-emerald-700">{msg}</div> : null}
          {err ? <div className="text-sm text-red-600">{err}</div> : null}

          <Card>
            <CardContent className="pt-5 space-y-2">
              <div className="text-sm font-semibold">Topic source material</div>
              <div className="text-xs text-slate-500">
                Suggested format: brief notes + a couple of examples + common mistakes.
              </div>
              <Textarea rows={20} value={content} onChange={(e) => setContent(e.target.value)} />
            </CardContent>
          </Card>

          <div className="flex items-center gap-2">
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
            <Button variant="ghost" onClick={load} disabled={saving}>
              Reload
            </Button>
          </div>
        </div>
      )}
    </AppShell>
  );
}