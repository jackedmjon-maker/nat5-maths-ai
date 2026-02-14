import { NextResponse } from "next/server";
import { openai } from "../../../lib/openai";
import { supabaseServer } from "../../../lib/supabaseServer";

export const runtime = "nodejs";

type GenerateBody = { topicId: string; mode: "generate" };
type MarkBody = { topicId: string; mode: "mark"; questions: any[]; answers: any[] };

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
    const body = (await req.json()) as GenerateBody | MarkBody;
    const topicId = body?.topicId;

    if (!topicId) return NextResponse.json({ error: "Missing topicId" }, { status: 400 });

    // --- Auth required ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const userRes = await supabaseServer.auth.getUser(token);
    const userId = userRes.data?.user?.id;
    if (!userId || userRes.error) return NextResponse.json({ error: "Invalid session" }, { status: 401 });

    // --- Topic ---
    const topicRes = await supabaseServer
      .from("topics")
      .select("id,title")
      .eq("id", topicId)
      .single();

    if (topicRes.error) return NextResponse.json({ error: topicRes.error.message }, { status: 400 });

    // Ensure topic_content exists
    const up = await supabaseServer.from("topic_content").upsert({ topic_id: topicId });
    if (up.error) return NextResponse.json({ error: up.error.message }, { status: 400 });

    const contentRes = await supabaseServer
      .from("topic_content")
      .select("content_md, learn_content_md, examples_md, common_mistakes_md")
      .eq("topic_id", topicId)
      .maybeSingle();

    if (contentRes.error) return NextResponse.json({ error: contentRes.error.message }, { status: 400 });

    const title = topicRes.data.title;
    const content = buildContent(contentRes.data) || "(No admin notes yet. Keep it Nat 5 and basic.)";

    const system = `
You are an SQA National 5 Mathematics question writer and marker.
Be precise and fair.
When asked for JSON, output STRICT JSON only (no markdown).
`.trim();

    // ----------------------------
    // GENERATE (limit this)
    // ----------------------------
    if (body.mode === "generate") {
      const TEST_GENERATE_DAILY_LIMIT = 5;
      const todayISO = startOfTodayUTCISO();

      const genCountRes = await supabaseServer
        .from("usage_logs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("action", "test_generate")
        .gte("created_at", todayISO);

      const genCount = genCountRes.count ?? 0;

      if (genCount >= TEST_GENERATE_DAILY_LIMIT) {
        return NextResponse.json(
          {
            error:
              "Daily limit reached. You have generated all your tests for today. Please come back tomorrow.",
          },
          { status: 429 }
        );
      }

      const prompt = `
TOPIC: ${title}

ADMIN SOURCE (reference only):
${content}

TASK:
Create exactly 5 National 5 questions on this topic.
Make them accessible (many students struggle).
Mix difficulty: 3 easy, 2 medium.

Return STRICT JSON only:

{
  "questions": [
    {
      "id": "q1",
      "question": "text",
      "answer_type": "number|algebra|text",
      "mark_scheme": "short bullet mark scheme",
      "final_answer": "concise final answer"
    }
  ]
}

No extra keys. No markdown.
`.trim();

      const ai = await openai.responses.create({
        model: "gpt-5-nano",
        input: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        text: { format: { type: "json_object" } },
      });

      // Usage log: test_generate
      const log = await supabaseServer.from("usage_logs").insert({
        user_id: userId,
        action: "test_generate",
      });
      if (log.error) console.error("usage_logs test_generate insert error:", log.error.message);

      return NextResponse.json(JSON.parse(ai.output_text));
    }

    // ----------------------------
    // MARK (not limited)
    // ----------------------------
    const { questions, answers } = body as MarkBody;

    if (!Array.isArray(questions) || !Array.isArray(answers)) {
      return NextResponse.json({ error: "Missing questions/answers" }, { status: 400 });
    }

    const prompt = `
TOPIC: ${title}

QUESTIONS (with mark schemes and final answers):
${JSON.stringify(questions)}

STUDENT ANSWERS:
${JSON.stringify(answers)}

TASK:
Mark each answer.
Be kind and very clear.
Return STRICT JSON only:

{
  "results": [
    {
      "id": "q1",
      "correct": true,
      "score": 1,
      "max_score": 1,
      "feedback": "1-2 short sentences",
      "model_working": "very short method"
    }
  ],
  "total_score": 0,
  "max_total": 0
}

No extra keys. No markdown.
`.trim();

    const ai = await openai.responses.create({
      model: "gpt-5-nano",
      input: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      text: { format: { type: "json_object" } },
    });

    const marked = JSON.parse(ai.output_text);

    // Progress: mark test completed
    const prog = await supabaseServer
      .from("topic_progress")
      .upsert(
        {
          user_id: userId,
          topic_id: topicId,
          test_completed: true,
          last_activity: new Date().toISOString(),
        },
        { onConflict: "user_id,topic_id" }
      );
    if (prog.error) console.error("topic_progress upsert error:", prog.error.message);

    // Usage log: test_mark (optional)
    const log = await supabaseServer.from("usage_logs").insert({
      user_id: userId,
      action: "test_mark",
    });
    if (log.error) console.error("usage_logs test_mark insert error:", log.error.message);

    return NextResponse.json(marked);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}