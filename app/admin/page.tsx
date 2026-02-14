"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseBrowser";
import { getMyRole } from "../../lib/auth";
import { AppShell } from "../../components/app-shell";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";

export default function AdminHome() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      const role = await getMyRole();
      if (role !== "admin") {
        router.replace("/dashboard");
        return;
      }
      if (!alive) return;
      setLoading(false);
    })();

    return () => { alive = false; };
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <AppShell
      title="Admin"
      subtitle="Manage units, topics, and AI content."
      right={<Button variant="secondary" onClick={logout}>Logout</Button>}
    >
      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(2,6,23,0.06)]">
            <div>
              <div className="text-lg font-semibold">Control panel</div>
              <div className="text-sm text-slate-500">Edit the course structure and content.</div>
            </div>
            <Badge tone="green">Admin</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link href="/admin/units" className="group">
              <Card className="transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(2,6,23,0.10)]">
                <CardContent className="pt-5 space-y-2">
                  <div className="text-base font-semibold">Edit units</div>
                  <div className="text-sm text-slate-500">Add/remove/rename/reorder units and manage topics.</div>
                  <div className="pt-2">
                    <Button className="w-full">Open</Button>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/dashboard" className="group">
              <Card className="transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(2,6,23,0.10)]">
                <CardContent className="pt-5 space-y-2">
                  <div className="text-base font-semibold">Student view</div>
                  <div className="text-sm text-slate-500">See what students see and test flow.</div>
                  <div className="pt-2">
                    <Button variant="secondary" className="w-full">Open</Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}