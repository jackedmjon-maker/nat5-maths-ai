"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "../../lib/supabaseBrowser";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onLogin() {
    setErr(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setErr(error.message);
      setLoading(false);
      return;
    }

    const { data: u } = await supabase.auth.getUser();
    const user = u.user;

    if (user) {
      const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      router.replace(prof?.role === "admin" ? "/admin" : "/dashboard");
    } else {
      router.replace("/dashboard");
    }

    setLoading(false);
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Log in to continue.</p>
        </div>

        <Card>
          <CardHeader>
            <div className="text-sm font-medium text-slate-900">Login</div>
            <div className="text-xs text-slate-500">Use your email + password.</div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />

            <Button onClick={onLogin} disabled={loading} className="w-full">
              {loading ? "Signing in…" : "Login"}
            </Button>

            {err ? <p className="text-sm text-red-600">{err}</p> : null}

            <p className="text-sm text-slate-600">
              No account?{" "}
              <Link className="text-blue-700 hover:underline" href="/signup">
                Sign up
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}