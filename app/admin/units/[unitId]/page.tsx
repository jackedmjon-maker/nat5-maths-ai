"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseBrowser";
import { getMyRole } from "../../../../lib/auth";

type Topic = { id: string; title: string; order_index: number };
type Unit = { id: string; title: string };

export default function AdminTopicsPage() {
  const router = useRouter();
  const pathname = usePathname();

  // /admin/units/<unitId>
  const unitId = useMemo(() => {
    const parts = (pathname ?? "").split("/").filter(Boolean);
    return parts[2] ?? "";
  }, [pathname]);

  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const sorted = useMemo(() => [...topics].sort((a, b) => a.order_index - b.order_index), [topics]);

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
    setLoading(true);

    const ok = await guardAdmin();
    if (!ok) return;

    if (!unitId) {
      setErr("Missing unitId in URL.");
      setLoading(false);
      return;
    }

    const unitRes = await supabase.from("units").select("id,title").eq("id", unitId).single();
    if (unitRes.error) setErr(unitRes.error.message);
    setUnit(unitRes.data ?? null);

    const topicsRes = await supabase
      .from("topics")
      .select("id,title,order_index")
      .eq("unit_id", unitId)
      .order("order_index", { ascending: true });

    if (topicsRes.error) setErr((prev) => prev ?? topicsRes.error!.message);
    setTopics(topicsRes.data ?? []);

    setLoading(false);
  }

  async function addTopic() {
    setErr(null);
    const t = newTitle.trim();
    if (!t) return;

    const insert = await supabase
      .from("topics")
      .insert({ unit_id: unitId, title: t, order_index: topics.length })
      .select("id")
      .single();

    if (insert.error) {
      setErr(insert.error.message);
      return;
    }

    if (insert.data?.id) {
      await supabase.from("topic_content").upsert({ topic_id: insert.data.id });
    }

    setNewTitle("");
    await load();
  }

  async function renameTopic(id: string, title: string) {
    setErr(null);
    const t = title.trim();
    if (!t) return;

    const { error } = await supabase.from("topics").update({ title: t }).eq("id", id);
    if (error) setErr(error.message);
    await load();
  }

  async function deleteTopic(id: string) {
    setErr(null);
    const { error } = await supabase.from("topics").delete().eq("id", id);
    if (error) setErr(error.message);
    await load();
  }

  async function move(id: string, dir: "up" | "down") {
    setErr(null);
    const i = sorted.findIndex((t) => t.id === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= sorted.length) return;

    const a = sorted[i];
    const b = sorted[j];

    await supabase.from("topics").update({ order_index: b.order_index }).eq("id", a.id);
    await supabase.from("topics").update({ order_index: a.order_index }).eq("id", b.id);
    await load();
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId]);

  if (loading) return <main style={{ padding: 20 }}>Loading…</main>;

  return (
    <main style={{ maxWidth: 1000, margin: "40px auto", padding: 16 }}>
      <button onClick={() => router.push("/admin/units")}>← Back</button>
      <h1 style={{ marginTop: 12 }}>{unit ? `Topics: ${unit.title}` : "Topics"}</h1>

      {err && <p style={{ color: "crimson" }}>{err}</p>}

      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Add a topic" style={{ flex: 1, padding: 10 }} />
        <button onClick={addTopic}>Add</button>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
        {sorted.map((t, idx) => (
          <div key={t.id} style={{ border: "1px solid #ddd", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", gap: 10 }}>
              <input
                value={t.title}
                onChange={(e) => {
                  const v = e.target.value;
                  setTopics((prev) => prev.map((x) => (x.id === t.id ? { ...x, title: v } : x)));
                }}
                style={{ flex: 1, padding: 10 }}
              />
              <button onClick={() => renameTopic(t.id, t.title)}>Save</button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <button disabled={idx === 0} onClick={() => move(t.id, "up")}>↑</button>
                <button disabled={idx === sorted.length - 1} onClick={() => move(t.id, "down")}>↓</button>
                <button onClick={() => router.push(`/admin/topic/${t.id}`)}>Edit AI content</button>
              </div>

              <button onClick={() => deleteTopic(t.id)} style={{ color: "crimson" }}>Delete</button>
            </div>
          </div>
        ))}

        {sorted.length === 0 && <p style={{ opacity: 0.7 }}>No topics yet.</p>}
      </div>
    </main>
  );
}