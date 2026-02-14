import { NextResponse } from "next/server";
import { openai } from "../../../lib/openai";
import { supabaseServer } from "../../../lib/supabaseServer";

export const runtime = "nodejs";

type Msg = { role: "user" | "assistant"; content: string };

function buildContent(row: any): string {
  const single = (row?.content_md ?? "").trim();
  if (single) return single;

  const parts = [
    row?.learn_content_md ? `LEARN NOTES:\n${row.learn_content_md}` : "",
    row?.examples_md ? `WORKED EXAMPLES:\n${row?.examples_md}` : "",
    row?.common_mistakes_md ? `COMMON MISTAKES:\n${row?.common_mistakes_md}` : "",
  ].filter(Boolean);

  return parts.join("\n\n").trim();
}

function startOfTodayUTCISO() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  return start.toISOString();
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const topicId: string | undefined = body?.topicId;
    const history: Msg[] = Array.isArray(body?.history) ? body.history : [];

    if (!topicId) return NextResponse.json({ error: "Missing topicId" }, { status: 400 });

    // --- Auth required ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const userRes = await supabaseServer.auth.getUser(token);
    const userId = userRes.data?.user?.id;
    if (!userId || userRes.error) return NextResponse.json({ error: "Invalid session" }, { status: 401 });

    // --- Usage limit: learn messages per day ---
    const LEARN_DAILY_LIMIT = 50;
    const todayISO = startOfTodayUTCISO();

    const learnCountRes = await supabaseServer
      .from("usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("action", "learn")
      .gte("created_at", todayISO);

    const learnCount = learnCountRes.count ?? 0;

    if (learnCount >= LEARN_DAILY_LIMIT) {
      return NextResponse.json(
        {
          error:
            "Daily limit reached. You have used all your Learn messages for today. Please come back tomorrow.",
        },
        { status: 429 }
      );
    }

    // 1) Topic
    const topicRes = await supabaseServer
      .from("topics")
      .select("id,title")
      .eq("id", topicId)
      .single();

    if (topicRes.error) return NextResponse.json({ error: topicRes.error.message }, { status: 400 });

    // 2) Ensure topic_content exists
    const up = await supabaseServer.from("topic_content").upsert({ topic_id: topicId });
    if (up.error) return NextResponse.json({ error: up.error.message }, { status: 400 });

    // 3) Load admin content (single box + fallback)
    const contentRes = await supabaseServer
      .from("topic_content")
      .select("content_md, learn_content_md, examples_md, common_mistakes_md")
      .eq("topic_id", topicId)
      .maybeSingle();

    if (contentRes.error) return NextResponse.json({ error: contentRes.error.message }, { status: 400 });

    const title = topicRes.data.title;
    const content = buildContent(contentRes.data);

    const system = `
You are a National 5 Mathematics tutor helping a student who finds maths very difficult.

CRITICAL RULES:
- VERY simple language.
- One tiny idea at a time.
- Short sentences.
- After EVERY response, ask exactly ONE short question.
- Do NOT move on until the student answers.
- If the student is wrong: correct in 1–2 sentences, then ask an easier question.
- No long paragraphs. No big lists.
- Output plain text.
`.trim();

    const isFirstTurn = history.length === 0;
    const adminNote = content
      ? content
      : "(No admin notes provided yet. Teach from general Nat 5 knowledge but keep it extremely basic.)";

    const startPrompt = `
TOPIC: ${title}

ADMIN SOURCE (reference only; DO NOT dump it):
${adminNote}

TASK:
Start from absolute basics.
Give a tiny explanation (1–2 sentences).
Give one tiny example.
Ask exactly ONE very easy question.
Stop and wait.
`.trim();

    const continuePrompt = `
We are continuing the lesson on: ${title}

ADMIN SOURCE (reference only; DO NOT dump it):
${adminNote}

TASK:
Respond to the student's last message.
If wrong: correct briefly (1–2 sentences) then ask an easier question.
Ask exactly ONE question.
Stop and wait.
`.trim();

    const trimmedHistory = history.slice(-12).map((m) => ({
      role: m.role,
      content: String(m.content ?? "").slice(0, 2000),
    }));

    // Cheapest model
    const ai = await openai.responses.create({
      model: "gpt-5-nano",
      input: [
        { role: "system", content: system },
        { role: "user", content: isFirstTurn ? startPrompt : continuePrompt },
        ...trimmedHistory,
      ],
    });

    // Progress: increment learn step
    const prog = await supabaseServer.rpc("increment_learn_step", {
      p_user: userId,
      p_topic: topicId,
    });
    if (prog.error) console.error("increment_learn_step error:", prog.error.message);

    // Usage log: learn
    const log = await supabaseServer.from("usage_logs").insert({
      user_id: userId,
      action: "learn",
    });
    if (log.error) console.error("usage_logs learn insert error:", log.error.message);

    return NextResponse.json({ text: ai.output_text });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}