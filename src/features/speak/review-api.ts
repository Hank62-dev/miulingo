import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { spendAiTurn } from "@/features/plan/lib/quota";
import type { TurnFeedback } from "@/features/speak/lib/scenarios";
import { coachNote } from "@/features/memory/lib/learner";
import { getLearner, remember } from "@/features/memory/lib/learner-db";
import { Remember, REMEMBER_SCHEMA, rememberTask } from "@/features/memory/lib/notes";
import { watchRequest } from "@/features/security/lib/watch";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { isFreeTalk, missionsNote, occasion } from "@/features/speak/lib/scene";
import { describeGeminiError, generateJson, hasGemini } from "@/shared/ai/gemini";
import { createClient, getUser } from "@/shared/supabase/server";

const Body = z.object({
  scenarioId: z.string().max(40),
  turns: z.array(z.object({ role: z.enum(["ai", "user"]), en: z.string().max(800) })).min(1).max(120),
});

/** The learner's latest lines are marked; on a very long call the first ones go without. */
const MAX_MARKED = 40;

const SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          n: { type: "integer" },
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
        required: ["n", "score", "corrections", "better", "tip_vi"],
      },
    },
    mission_done: { type: "array", items: { type: "integer" } },
  },
  required: ["lines", "mission_done"],
};

const Marks = z.object({
  lines: z
    .array(
      z.object({
        n: z.number().int(),
        score: z.number(),
        corrections: z.array(z.object({ wrong: z.string(), right: z.string(), explain_vi: z.string().default("") })).default([]),
        better: z.string().default(""),
        tip_vi: z.string().default(""),
      }),
    )
    .min(1),
  mission_done: z.array(z.number().int()).default([]),
  remember: Remember,
});

/** Marks a whole call at once, after hanging up, so nothing interrupts it and it costs a single AI turn. */
export async function handleCallReview(request: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
  if (!hasGemini()) return NextResponse.json({ error: "Miu AI đang tạm nghỉ, bạn quay lại sau nhé." }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const [locked, [scenario, learner]] = await Promise.all([
    watchRequest(request, "review"),
    parsed.success ? Promise.all([getScenario(parsed.data.scenarioId), getLearner()]) : ([null, null] as const),
  ]);
  if (locked) return locked;
  if (!parsed.success || !scenario) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });

  const { turns } = parsed.data;
  // Only free talk is remembered: in a role the learner plays a part.
  const keep = isFreeTalk(scenario) ? learner : null;
  const mine = turns.flatMap((t, i) => (t.role === "user" && t.en.trim() ? [i] : [])).slice(-MAX_MARKED);
  if (!mine.length) return NextResponse.json({ error: "Bạn chưa nói câu nào trong cuộc gọi." }, { status: 400 });

  const spent = await spendAiTurn(await createClient());
  if (spent) return NextResponse.json({ error: spent }, { status: 429 });

  const t0 = performance.now();
  try {
    const r = Marks.parse(
      await generateJson<unknown>({
        system: `You are a kind English coach. A Vietnamese learner (level: ${scenario.level}) has just finished a phone call, ${occasion(scenario)}${missionsNote(scenario)}
The call was written down by speech recognition, so ignore punctuation, capital letters, filler words, false starts and words that were clearly misheard.
For every learner line with a number, return one entry in "lines" with that "n":
- "score": 0–100 for grammar, vocabulary and naturalness. Be encouraging: understandable with small mistakes ≈ 70–85. A short answer that does its job is correct.
- "corrections": up to 2 real mistakes copied from that line: the wrong part, ONE corrected phrase that replaces it word for word, and a short explanation in Vietnamese. [] if none.
- "better": how a native speaker would naturally say it, or "" if it is already natural.
- "tip_vi": one short tip in Vietnamese, or "" if there is nothing useful to add.
"mission_done": ${scenario.mission.length ? "indexes of the missions the learner completed during the call" : "always []"}.${coachNote(learner)}${keep ? `\n${rememberTask(keep.notes, keep.today, "the numbered lines")}` : ""}`,
        contents: [{ role: "user", parts: [{ text: turns.map((t, i) => (t.role === "ai" ? `Partner: ${t.en}` : `Learner [${i}]: ${t.en}`)).join("\n") }] }],
        schema: keep ? { ...SCHEMA, properties: { ...SCHEMA.properties, remember: REMEMBER_SCHEMA }, required: [...SCHEMA.required, "remember"] } : SCHEMA,
        temperature: 0.3,
        hedgeAfterMs: 6_000,
        timeoutMs: 25_000,
        signal: request.signal,
      }),
    );
    console.info(`[speak] call review: ${mine.length} lines in ${Math.round(performance.now() - t0)}ms`);
    const marks: { index: number; feedback: TurnFeedback }[] = r.lines
      .filter((l) => mine.includes(l.n))
      .map(({ n, score, corrections, better, tip_vi }) => ({
        index: n,
        feedback: { score: Math.max(0, Math.min(100, Math.round(score))), corrections: corrections.slice(0, 2), better, tip_vi },
      }));
    if (!marks.length) throw new Error("no line was marked");
    const remembered = keep ? await remember(r.remember.slice(0, 4), keep.notes) : [];
    return NextResponse.json({ remembered, marks, mission_done: r.mission_done.filter((i) => i >= 0 && i < scenario.mission.length) });
  } catch (e) {
    console.error("[speak] call review error", e);
    return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
  }
}
