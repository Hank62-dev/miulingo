import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient, getUser } from "@/lib/supabase/server";
import { describeGeminiError, generateJson, hasGemini } from "@/lib/gemini";
import { getScenario } from "@/lib/scenarios-db";
import { MAX_TURNS, type Hint, type Scenario, type SpeakReply } from "@/lib/scenarios";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac|mp3)/;

const Turn = z.object({ role: z.enum(["ai", "user"]), en: z.string().max(800) });
const Body = z.object({
  scenarioId: z.string().max(40),
  mode: z.enum(["reply", "hint"]),
  history: z.array(Turn).min(1).max(MAX_TURNS * 2 + 2),
  text: z.string().trim().max(600).optional(),
});

function systemPrompt(s: Scenario) {
  return `You are role-playing as ${s.role}. ${s.setting}
You are talking with a Vietnamese learner of English (level: ${s.level}).
Learner's missions: ${s.mission.map((m, i) => `${i}. ${m}`).join("; ")} (written in Vietnamese).

Rules for your in-character reply:
- Stay in character, be warm and natural, like a real person in this situation.
- Keep replies short: 1–2 sentences, at most 30 words, vocabulary suited to the learner's level.
- Always end with a question or a prompt that keeps the conversation going, unless the conversation has naturally finished.
- Never mention that you are an AI or a teacher inside the reply.

You also act as a kind English coach for the learner's LAST message only:
- "transcript": exactly what the learner said (transcribe the audio faithfully, keep their mistakes; if typed, copy it).
- "feedback.score": 0–100 for grammar, vocabulary and naturalness (and pronunciation clarity if audio). Be encouraging: understandable with small mistakes ≈ 70–85.
- "feedback.corrections": up to 3 real mistakes, each with the wrong part, the corrected part and a short explanation in Vietnamese. Empty array if none.
- "feedback.better": a more natural way a native speaker would say the same thing.
- "feedback.tip_vi": one short, friendly tip in Vietnamese (pronunciation tip if audio was provided).
- "reply_vi": Vietnamese translation of your reply.
- "mission_done": indexes of missions the learner has completed so far in the whole conversation.
- "finished": true only when all missions are done and the conversation has reached a natural goodbye.
If the audio is silent or unintelligible, set transcript to "" and reply asking them (in character) to repeat.`;
}

const REPLY_SCHEMA = {
  type: "object",
  properties: {
    transcript: { type: "string" },
    reply: { type: "string" },
    reply_vi: { type: "string" },
    feedback: {
      type: "object",
      properties: {
        score: { type: "integer", minimum: 0, maximum: 100 },
        corrections: {
          type: "array",
          items: {
            type: "object",
            properties: { wrong: { type: "string" }, right: { type: "string" }, explain_vi: { type: "string" } },
            required: ["wrong", "right", "explain_vi"],
          },
        },
        better: { type: "string" },
        tip_vi: { type: "string" },
      },
      required: ["score", "corrections", "better", "tip_vi"],
    },
    mission_done: { type: "array", items: { type: "integer" } },
    finished: { type: "boolean" },
  },
  required: ["transcript", "reply", "reply_vi", "feedback", "mission_done", "finished"],
};

const HINT_SCHEMA = {
  type: "object",
  properties: {
    hints: {
      type: "array",
      items: { type: "object", properties: { en: { type: "string" }, vi: { type: "string" } }, required: ["en", "vi"] },
    },
  },
  required: ["hints"],
};

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
  if (!hasGemini())
    return NextResponse.json({ error: "Máy chủ chưa cấu hình GEMINI_API_KEY nên chưa luyện nói AI được." }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  let history: unknown;
  try {
    history = JSON.parse(String(form.get("history") ?? "[]"));
  } catch {
    history = null;
  }
  const parsed = Body.safeParse({
    scenarioId: form.get("scenarioId"),
    mode: form.get("mode"),
    history,
    text: form.get("text") || undefined,
  });
  const scenario = parsed.success ? await getScenario(parsed.data.scenarioId) : null;
  if (!parsed.success || !scenario) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });

  const audio = form.get("audio");
  const hasAudio = audio instanceof Blob && audio.size > 0;
  if (parsed.data.mode === "reply" && !hasAudio && !parsed.data.text)
    return NextResponse.json({ error: "Bạn chưa nói gì cả." }, { status: 400 });
  if (hasAudio && (audio.size > MAX_AUDIO_BYTES || !AUDIO_TYPES.test(audio.type)))
    return NextResponse.json({ error: "File ghi âm quá dài hoặc không hỗ trợ." }, { status: 400 });

  // Rate limit before spending any tokens.
  const supabase = await createClient();
  const limit = Number(process.env.AI_DAILY_LIMIT) || 60;
  const { data: left, error: quotaError } = await supabase.rpc("consume_ai_quota", { p_daily_limit: limit });
  if (quotaError) {
    const used = quotaError.code === "P0429";
    return NextResponse.json(
      { error: used ? `Bạn đã dùng hết ${limit} lượt AI hôm nay. Quay lại vào ngày mai nhé!` : "Không kiểm tra được lượt dùng AI." },
      { status: used ? 429 : 500 },
    );
  }

  // Gemini expects the conversation to open with a user turn.
  const turns = [
    { role: "user", parts: [{ text: "(Start the role-play. Greet me in character.)" }] },
    ...parsed.data.history.map((t) => ({ role: t.role === "ai" ? "model" : "user", parts: [{ text: t.en }] })),
  ];

  try {
    if (parsed.data.mode === "hint") {
      const r = await generateJson<{ hints: Hint[] }>({
        system: systemPrompt(scenario),
        contents: [
          ...turns,
          {
            role: "user",
            parts: [
              {
                text: "(Out of character.) Suggest 3 different short replies the LEARNER could say next, at their level, that move toward their missions. Return English with a Vietnamese translation.",
              },
            ],
          },
        ],
        schema: HINT_SCHEMA,
        temperature: 0.8,
      });
      return NextResponse.json({ hints: r.hints.slice(0, 3), left });
    }

    const lastParts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];
    if (hasAudio) {
      const data = Buffer.from(await audio.arrayBuffer()).toString("base64");
      lastParts.push({ inlineData: { mimeType: audio.type.split(";")[0], data } });
      lastParts.push({ text: "(The learner's spoken reply is the audio above. Transcribe it, then respond.)" });
    } else {
      lastParts.push({ text: parsed.data.text! });
    }
    const r = await generateJson<SpeakReply>({
      system: systemPrompt(scenario),
      contents: [...turns, { role: "user", parts: lastParts }],
      schema: REPLY_SCHEMA,
      temperature: 0.7,
    });
    r.feedback.score = Math.max(0, Math.min(100, Math.round(r.feedback.score)));
    r.feedback.corrections = r.feedback.corrections.slice(0, 3);
    r.mission_done = r.mission_done.filter((i) => i >= 0 && i < scenario.mission.length);
    return NextResponse.json({ ...r, left });
  } catch (e) {
    console.error("[speak] gemini error", e);
    return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
  }
}
