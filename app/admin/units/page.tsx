"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseBrowser";
import { getMyRole } from "../../../lib/auth";

type Unit = { id: string; title: string; order_index: number };

export default function AdminUnitsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [units, setUnits] = useState<Unit[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const sorted = useMemo(() => [...units].sort((a, b) => a.order_index - b.order_index), [units]);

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

    const { data, error } = await supabase
      .from("units")
      .select("id,title,order_index")
      .order("order_index", { ascending: true });

    if (error) setErr(error.message);
    setUnits(data ?? []);
    setLoading(false);
  }

  async function addUnit() {
    setErr(null);
    const t = newTitle.trim();
    if (!t) return;

    const { error } = await supabase.from("units").insert({ title: t, order_index: units.length });
    if (error) setErr(error.message);

    setNewTitle("");
    await load();
  }

  async function renameUnit(id: string, title: string) {
    setErr(null);
    const t = title.trim();
    if (!t) return;

    const { error } = await supabase.from("units").update({ title: t }).eq("id", id);
    if (error) setErr(error.message);
    await load();
  }

  async function deleteUnit(id: string) {
    setErr(null);
    const { error } = await supabase.from("units").delete().eq("id", id);
    if (error) setErr(error.message);
    await load();
  }

  async function move(id: string, dir: "up" | "down") {
    setErr(null);
    const i = sorted.findIndex((u) => u.id === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= sorted.length) return;

    const a = sorted[i];
    const b = sorted[j];

    await supabase.from("units").update({ order_index: b.order_index }).eq("id", a.id);
    await supabase.from("units").update({ order_index: a.order_index }).eq("id", b.id);
    await load();
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <main style={{ padding: 20 }}>Loading…</main>;

  return (
    <main style={{ maxWidth: 1000, margin: "40px auto", padding: 16 }}>
      <button onClick={() => router.push("/admin")}>← Back</button>
      <h1 style={{ marginTop: 12 }}>Edit units</h1>

      {err && <p style={{ color: "crimson" }}>{err}</p>}

      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Add a unit" style={{ flex: 1, padding: 10 }} />
        <button onClick={addUnit}>Add</button>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
        {sorted.map((u, idx) => (
          <div key={u.id} style={{ border: "1px solid #ddd", borderRadius: 14, padding: 12, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", gap: 10 }}>
              <input
                value={u.title}
                onChange={(e) => {
                  const v = e.target.value;
                  setUnits((prev) => prev.map((x) => (x.id === u.id ? { ...x, title: v } : x)));
                }}
                style={{ flex: 1, padding: 10 }}
              />
              <button onClick={() => renameUnit(u.id, u.title)}>Save</button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <button disabled={idx === 0} onClick={() => move(u.id, "up")}>↑</button>
                <button disabled={idx === sorted.length - 1} onClick={() => move(u.id, "down")}>↓</button>
                <button onClick={() => router.push(`/admin/units/${u.id}`)}>Topics</button>
              </div>

              <button onClick={() => deleteUnit(u.id)} style={{ color: "crimson" }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}