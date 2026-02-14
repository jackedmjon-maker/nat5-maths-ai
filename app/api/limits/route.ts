import { NextResponse } from "next/server";
import { supabaseServer } from "../../../lib/supabaseServer";

export const runtime = "nodejs";

function startOfTodayUTCISO() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  return start.toISOString();
}

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const userRes = await supabaseServer.auth.getUser(token);
    const userId = userRes.data?.user?.id;
    if (!userId || userRes.error) return NextResponse.json({ error: "Invalid session" }, { status: 401 });

    const LEARN_DAILY_LIMIT = 50;
    const TEST_GENERATE_DAILY_LIMIT = 5;
    const todayISO = startOfTodayUTCISO();

    const learnCountRes = await supabaseServer
      .from("usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("action", "learn")
      .gte("created_at", todayISO);

    const genCountRes = await supabaseServer
      .from("usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("action", "test_generate")
      .gte("created_at", todayISO);

    const learnUsed = learnCountRes.count ?? 0;
    const testsUsed = genCountRes.count ?? 0;

    return NextResponse.json({
      limits: {
        learn_daily: LEARN_DAILY_LIMIT,
        test_generate_daily: TEST_GENERATE_DAILY_LIMIT,
      },
      used: {
        learn: learnUsed,
        test_generate: testsUsed,
      },
      remaining: {
        learn: Math.max(0, LEARN_DAILY_LIMIT - learnUsed),
        test_generate: Math.max(0, TEST_GENERATE_DAILY_LIMIT - testsUsed),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}