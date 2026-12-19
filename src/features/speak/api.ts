import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { describeGeminiError, generateJson, hasGemini, streamJson } from "@/shared/ai/gemini";
import { quickJson } from "@/shared/ai/live-json";
import { partialJsonString } from "@/shared/ai/partial-json";
import { coachNote, friendNote, hintNote, roleNote, type Learner } from "@/features/memory/lib/learner";
import { getLearner, remember } from "@/features/memory/lib/learner-db";
import { Remember, REMEMBER_SCHEMA, rememberTask } from "@/features/memory/lib/notes";
import { watchRequest } from "@/features/security/lib/watch";
import { noteQuotaHit } from "@/features/plan/lib/quota";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { isFreeTalk, manner, missionsNote, occasion } from "@/features/speak/lib/scene";
import { MAX_TURNS, type Scenario, type SpeakReply, type TurnFeedback } from "@/features/speak/lib/scenarios";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac|mp3)/;

const Turn = z.object({ role: z.enum(["ai", "user"]), en: z.string().max(800) });
const Body = z.object({
  scenarioId: z.string().max(40),
  mode: z.enum(["reply", "hint", "mark", "translate"]),
  history: z.array(Turn).min(1).max(MAX_TURNS * 2 + 2),
  text: z.string().trim().max(800).optional(),
});

/** How many past lines Miu sees. Older ones only slow the call down; missions are kept by the app. */
const HISTORY_WINDOW = 9;

/** The in-character partner: transcribes the learner and answers. Kept short, because the learner waits for it. */
function replyPrompt(s: Scenario, l: Learner | null) {
  return `You are ${s.role}. ${s.setting}
You are chatting in English with a Vietnamese learner (level: ${s.level}).${missionsNote(s)}
${manner(s)}${isFreeTalk(s) ? friendNote(l) : roleNote(l)}
Fields:
- "transcript": exactly what the learner just said, mistakes kept (copy it if typed). If the audio is silent or unclear: "" and stay in your role and ask them to repeat.
- "reply": your answer. "reply_vi": its Vietnamese translation.
${s.mission.length ? `- "mission_done": indexes of missions the learner has completed in the conversation you can see.
- "finished": true only when all missions are done and the conversation has reached a natural goodbye.` : `- "mission_done": always []. "finished": always false.`}`;
}

/** Only free talk is remembered: in a role the learner plays a part, and what they say may not be true of them. */
function keeps(s: Scenario, l: Learner | null): l is Learner {
  return isFreeTalk(s) && l !== null;
}
/** The schema with a place for things to remember, when they are wanted. */
const withRemember = (schema: { type: string; properties: object; required: string[] }, on: boolean) =>
  on ? { ...schema, properties: { ...schema.properties, remember: REMEMBER_SCHEMA }, required: [...schema.required, "remember"] } : schema;

/** The coach: judges only the learner's last line. Runs alongside the reply, so it never delays it. */
function coachPrompt(s: Scenario, l: Learner | null) {
  return `You are a kind English coach. A Vietnamese learner (level: ${s.level}) is ${occasion(s)}
Judge only the learner's answer, using exactly the transcribed words you are given: never correct a word that is not in them. If a recording is attached, use it only for pronunciation.
- "score": 0–100 for grammar, vocabulary and naturalness. Be encouraging: understandable with small mistakes ≈ 70–85.
- "corrections": up to 3 real mistakes: the wrong part, the corrected part and a short explanation in Vietnamese. "right" is ONE corrected phrase that replaces "wrong" word for word, with no brackets, slashes or alternatives; mention other good ways in explain_vi. [] if none.
- "better": how a native speaker would naturally say the same thing.
- "tip_vi": one short, friendly tip in Vietnamese (about pronunciation if there is a recording).
${keeps(s, l) ? `${rememberTask(l.notes, l.today, "this answer")}\n` : ""}A short, polite answer that does its job is correct: don't invent mistakes.${coachNote(l)}`;
}

/** For Live calls, where Miu answers elsewhere: writes down the learner's line, marks it and checks the missions, all in one go. */
function markPrompt(s: Scenario, l: Learner | null) {
  return `You are a kind English coach. A Vietnamese learner (level: ${s.level}) is ${occasion(s)}
${missionsNote(s).trim()}
Judge only the learner's latest answer.
- "transcript": exactly what they said, mistakes kept (copy it if typed). "" if the audio is silent or unclear.
- "score": 0–100 for grammar, vocabulary and naturalness. Be encouraging: understandable with small mistakes ≈ 70–85.
- "corrections": up to 3 real mistakes found in "transcript": the wrong part, the corrected part and a short explanation in Vietnamese. "right" is ONE corrected phrase that replaces "wrong" word for word, with no brackets, slashes or alternatives; mention other good ways in explain_vi. [] if none.
- "better": how a native speaker would naturally say the same thing.
- "tip_vi": one short, friendly tip in Vietnamese (about pronunciation if there is a recording).
- "mission_done": ${s.mission.length ? "indexes of missions the learner has completed so far in the conversation, including this answer" : "always []"}.
${keeps(s, l) ? `${rememberTask(l.notes, l.today, "this answer")}\n` : ""}A short, polite answer that does its job is correct: don't invent mistakes.${coachNote(l)}`;
}

// Field order matters: transcript and reply come first, so they can be used while the rest is written.
const REPLY_SCHEMA = {
  type: "object",
  properties: {
    transcript: { type: "string" },
    reply: { type: "string" },
    reply_vi: { type: "string" },
    mission_done: { type: "array", items: { type: "integer" } },
    finished: { type: "boolean" },
  },
  required: ["transcript", "reply", "reply_vi", "mission_done", "finished"],
};

const FEEDBACK_SCHEMA = {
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
};

const MARK_SCHEMA = {
  type: "object",
  properties: {
    transcript: { type: "string" },
    ...FEEDBACK_SCHEMA.properties,
    mission_done: { type: "array", items: { type: "integer" } },
  },
  required: ["transcript", ...FEEDBACK_SCHEMA.required, "mission_done"],
};

// Function arguments are not guaranteed to follow the schema, so they are checked.
const Marks = z.object({
  transcript: z.string(),
  score: z.number(),
  corrections: z.array(z.object({ wrong: z.string(), right: z.string(), explain_vi: z.string().default("") })).default([]),
  better: z.string().default(""),
  tip_vi: z.string().default(""),
  mission_done: z.array(z.number().int()).default([]),
  remember: Remember,
});
const Hints = z.object({ hints: z.array(z.object({ en: z.string(), vi: z.string() })).min(1) });

type Marked = TurnFeedback & { remember?: unknown };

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

export async function handleSpeakRequest(request: NextRequest) {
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
  const [locked, [scenario, learner]] = await Promise.all([
    watchRequest(request, "speak"),
    parsed.success ? Promise.all([getScenario(parsed.data.scenarioId), getLearner()]) : ([null, null] as const),
  ]);
  if (locked) return locked;
  if (!parsed.success || !scenario) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });

  const audio = form.get("audio");
  const hasAudio = audio instanceof Blob && audio.size > 0;
  const { mode } = parsed.data;
  if ((mode === "translate" && !parsed.data.text) || ((mode === "reply" || mode === "mark") && !hasAudio && !parsed.data.text))
    return NextResponse.json({ error: "Bạn chưa nói gì cả." }, { status: 400 });
  if (hasAudio && (audio.size > MAX_AUDIO_BYTES || !AUDIO_TYPES.test(audio.type)))
    return NextResponse.json({ error: "File ghi âm quá dài hoặc không hỗ trợ." }, { status: 400 });

  const t0 = performance.now();
  const ms = () => Math.round(performance.now() - t0);
  const abort = new AbortController();

  // The quota check runs alongside the AI call instead of before it; if the learner has no turns
  // left, the AI call is cancelled before anything reaches them.
  const supabase = await createClient();
  const limit = Number(process.env.AI_DAILY_LIMIT) || 150;
  const quota = supabase.rpc("consume_ai_quota", { p_daily_limit: limit }).then((res) => {
    if (res.error) abort.abort();
    if (res.error?.code === "P0429") noteQuotaHit(supabase);
    return res;
  });
  const quotaFailure = async () => {
    const { data: left, error } = await quota;
    if (!error) return { left, response: null };
    const used = error.code === "P0429";
    return {
      left: null,
      response: NextResponse.json(
        { error: used ? `Bạn đã dùng hết ${limit} lượt AI hôm nay. Quay lại vào ngày mai nhé!` : "Không kiểm tra được lượt dùng AI." },
        { status: used ? 429 : 500 },
      ),
    };
  };

  // Gemini expects the conversation to open with a user turn. Only the latest lines are sent.
  let recent = parsed.data.history.slice(-HISTORY_WINDOW);
  while (recent[0]?.role === "user") recent = recent.slice(1);
  const turns = [
    { role: "user", parts: [{ text: "(Start the conversation. Greet me.)" }] },
    ...recent.map((t) => ({ role: t.role === "ai" ? "model" : "user", parts: [{ text: t.en }] })),
  ];

  // The same conversation as plain text, for the one-question calls (hints, marks).
  const script = `Conversation so far:\n${recent.map((t) => `${t.role === "ai" ? "Partner" : "Learner"}: ${t.en}`).join("\n")}`;

  if (parsed.data.mode === "hint") {
    const hints = quickJson(
      {
        system: `You help a Vietnamese learner of English (level: ${scenario.level}) in a conversation. The partner is ${scenario.role}. ${scenario.setting}${missionsNote(scenario)}${hintNote(learner)}`,
        text: `${script}\nSuggest 3 different short replies the LEARNER could say next, at their level, ${scenario.mission.length ? "that move toward their missions" : "as a friend would: one about what was just said, one sharing something of their own, one starting a new subject"}: English ("en") with a Vietnamese translation ("vi").`,
        schema: HINT_SCHEMA,
        signal: abort.signal,
      },
      (raw) => Hints.parse(raw),
    );
    hints.catch(() => {});
    const { left, response } = await quotaFailure();
    if (response) return response;
    try {
      const r = await hints;
      console.info(`[speak] hint ${ms()}ms`);
      return NextResponse.json({ hints: r.hints.slice(0, 3), left });
    } catch (e) {
      console.error("[speak] gemini error", e);
      return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
    }
  }

  if (parsed.data.mode === "translate") {
    const translated = quickJson(
      {
        system: 'Translate the English line from a conversation into natural, everyday Vietnamese. "vi" is only the translation.',
        text: parsed.data.text!,
        schema: { type: "object", properties: { vi: { type: "string" } }, required: ["vi"] },
        signal: abort.signal,
      },
      (raw) => z.object({ vi: z.string().min(1) }).parse(raw),
    );
    translated.catch(() => {});
    const { left, response } = await quotaFailure();
    if (response) return response;
    try {
      return NextResponse.json({ vi: (await translated).vi, left });
    } catch (e) {
      console.error("[speak] translate error", e);
      return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
    }
  }

  if (mode === "mark") {
    const wav = hasAudio ? Buffer.from(await audio.arrayBuffer()) : undefined;
    const marks = quickJson(
      {
        system: markPrompt(scenario, learner),
        text: `${script}\n${wav ? "The learner's latest answer is the recording." : `The learner's latest answer, typed: "${parsed.data.text}"`}`,
        wav,
        schema: withRemember(MARK_SCHEMA, keeps(scenario, learner)),
        signal: abort.signal,
      },
      (raw) => Marks.parse(raw),
    );
    marks.catch(() => {});
    const { left, response } = await quotaFailure();
    if (response) return response;
    try {
      const { transcript, mission_done, remember: found, ...f } = await marks;
      const remembered = keeps(scenario, learner) && transcript.trim() ? await remember(found.slice(0, 2), learner.notes) : [];
      console.info(`[speak] mark ${hasAudio ? `audio ${Math.round(audio.size / 1024)}KB` : "text"} ${ms()}ms`);
      return NextResponse.json({
        transcript: transcript.trim(),
        feedback: { ...f, score: Math.max(0, Math.min(100, Math.round(f.score))), corrections: f.corrections.slice(0, 3) },
        remembered,
        mission_done: mission_done.filter((i) => i >= 0 && i < scenario.mission.length),
        left,
      });
    } catch (e) {
      console.error("[speak] mark error", e);
      return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
    }
  }

  const lastParts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];
  if (hasAudio) {
    const data = Buffer.from(await audio.arrayBuffer()).toString("base64");
    lastParts.push({ inlineData: { mimeType: audio.type.split(";")[0], data } });
    lastParts.push({ text: "(The learner's spoken reply is the audio above.)" });
  } else {
    lastParts.push({ text: parsed.data.text! });
  }
  const contents = [...turns, { role: "user", parts: lastParts }];

  // Events reach the learner as lines of JSON, as soon as each is ready:
  // "say" (what they said and Miu's answer, so the voice can start), "reply" (translation, missions),
  // then "feedback" (the coach's marks), or "error".
  let emit: (event: object) => void;
  const early: object[] = [];
  emit = (e) => early.push(e);
  const timings: string[] = [];

  // The coach starts as soon as the transcript is written, and marks exactly those words.
  // Letting it transcribe the audio on its own made it sometimes hear something else and
  // "correct" words the learner never said.
  const coach = new AbortController();
  let feedback: Promise<Marked> | null = null;
  const startCoach = (transcript: string) => {
    if (feedback || !transcript.trim()) return;
    timings.push(`coach from ${ms()}ms`);
    const words = `The partner said: "${recent.at(-1)?.en ?? scenario.opening.en}"\nThe learner answered, as transcribed: "${transcript.trim()}"`;
    feedback = generateJson<Marked>({
      system: coachPrompt(scenario, learner),
      contents: [
        {
          role: "user",
          parts: hasAudio
            ? [{ text: `${words}\nTheir recording is below; use it only to judge pronunciation.` }, lastParts[0]]
            : [{ text: words }],
        },
      ],
      schema: withRemember(FEEDBACK_SCHEMA, keeps(scenario, learner)),
      temperature: 0.3,
      // Marks normally take under 2s; past that another model joins in rather than waiting in line.
      hedgeAfterMs: 2_500,
      timeoutMs: 10_000,
      signal: AbortSignal.any([abort.signal, coach.signal]),
    });
    feedback.catch(() => {});
  };

  let said = false;
  const reply = streamJson<Omit<SpeakReply, "feedback">>({
    system: replyPrompt(scenario, learner),
    contents,
    schema: REPLY_SCHEMA,
    temperature: 0.7,
    // The light model answers a short in-character line in ~2s; the main one is kept as the backup.
    lightFirst: true,
    timeoutMs: 6_000,
    fallbackTimeoutMs: 10_000,
    signal: abort.signal,
    onText: (soFar) => {
      if (said) return;
      const transcript = partialJsonString(soFar, "transcript");
      if (transcript !== undefined) startCoach(transcript);
      const answer = transcript === undefined ? undefined : partialJsonString(soFar, "reply");
      if (answer === undefined) return;
      said = true;
      timings.push(`say ${ms()}ms`);
      emit({ t: "say", transcript, reply: answer });
    },
  });
  reply.catch(() => {});

  const { left, response } = await quotaFailure();
  if (response) return response;
  timings.push(`quota ${ms()}ms`);

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      emit = (e) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      early.forEach(emit);
      try {
        const r = await reply;
        timings.push(`reply ${ms()}ms`);
        const mission_done = r.mission_done.filter((i) => i >= 0 && i < scenario.mission.length);
        emit({ t: "reply", transcript: r.transcript, reply: r.reply, reply_vi: r.reply_vi, mission_done, finished: r.finished, left });
        startCoach(r.transcript); // if the transcript only came with the whole reply
        if (!feedback) {
          coach.abort();
        } else {
          try {
            const { remember: found, ...f } = await (feedback as Promise<Marked>);
            timings.push(`feedback ${ms()}ms`);
            f.score = Math.max(0, Math.min(100, Math.round(f.score)));
            f.corrections = f.corrections.slice(0, 3);
            emit({ t: "feedback", feedback: f });
            if (keeps(scenario, learner)) {
              const notes = await remember(Remember.parse(found).slice(0, 2), learner.notes);
              if (notes.length) emit({ t: "remembered", notes });
            }
          } catch (e) {
            console.error("[speak] feedback error", e);
            emit({ t: "feedback_error" });
          }
        }
      } catch (e) {
        coach.abort();
        console.error("[speak] gemini error", e);
        emit({ t: "error", error: describeGeminiError(e) });
      } finally {
        console.info(`[speak] ${hasAudio ? `audio ${Math.round(audio.size / 1024)}KB` : "text"} · ${timings.join(" · ")}`);
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
