import "server-only";
import { generateJson } from "@/shared/ai/gemini";
import { CEFR, type Cefr } from "./placement";

export type SpeechAssessment = { heard: boolean; transcript: string; level: Cefr; comment: string };

/** Miu listens to the learner's short spoken answer and places it on the CEFR scale. */
export async function assessSpeech(audio: { mimeType: string; data: string }, question: string): Promise<SpeechAssessment> {
  const r = await generateJson<{ transcript: string; level: string; comment_vi: string }>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You are a fair, kind English speaking examiner for a Vietnamese learner. The learner answered the question below out loud in up to 30 seconds.
Rate the answer on the CEFR scale from A1 to C1 using range of vocabulary, grammar accuracy, fluency, coherence and pronunciation. A short but correct answer to a simple question can still be A2; reserve B2+ for answers with clear, connected reasons and varied language.
Fields:
- "transcript": what the learner said, mistakes kept. "" if the audio is silent, not English, or too unclear to judge.
- "level": A1, A2, B1, B2 or C1.
- "comment_vi": 2 short sentences in Vietnamese addressing the learner as "bạn": one thing they did well and one concrete thing to improve.`,
    contents: [
      {
        role: "user",
        parts: [{ text: `Question: ${question}` }, { inlineData: audio }, { text: "(The learner's spoken answer is the audio above.)" }],
      },
    ],
    schema: {
      type: "object",
      properties: {
        transcript: { type: "string" },
        level: { type: "string", enum: [...CEFR] },
        comment_vi: { type: "string" },
      },
      required: ["transcript", "level", "comment_vi"],
    },
    temperature: 0.2,
    // Someone is waiting: another model joins every 6s, and all of them are done within about 40s.
    hedgeAfterMs: 6_000,
    maxAttempts: 4,
    timeoutMs: 20_000,
  });
  const transcript = String(r.transcript ?? "").trim().slice(0, 1000);
  return {
    heard: transcript.length > 0,
    transcript,
    level: (CEFR as readonly string[]).includes(r.level) ? (r.level as Cefr) : "A1",
    comment: String(r.comment_vi ?? "").trim().slice(0, 400),
  };
}
