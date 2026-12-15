import { GoogleGenAI, Modality } from "@google/genai";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { spendAiTurn } from "@/features/plan/lib/quota";
import { LIVE_MAX_MINUTES, LIVE_MODEL, LIVE_VOICE_IDS } from "@/features/speak/lib/live";
import type { Scenario } from "@/features/speak/lib/scenarios";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { describeGeminiError, hasGemini } from "@/shared/ai/gemini";
import { createClient, getUser } from "@/shared/supabase/server";

const Body = z.object({ scenarioId: z.string().max(40), voice: z.enum(LIVE_VOICE_IDS) });

function livePrompt(s: Scenario) {
  return `You are ${s.role}. ${s.setting}
You are on a voice call in English with a Vietnamese learner (level: ${s.level}). Their missions, in Vietnamese: ${s.mission.join("; ")}.
Stay in character: warm, lively and natural. Answer in 1–2 short sentences (at most 30 words), with words suited to their level, usually ending with a question. Speak clearly and a little slowly. Always speak English. Never say you are an AI or a teacher.
They may say their last line again in a better way: then just answer the new version, as if it were the first time.
If you could not hear or understand them, ask them in character to repeat.
When told to start the role-play, say exactly: "${s.opening.en}"`;
}

/**
 * Gives the browser a one-use pass to open a single Live call. The real API key stays here, and the
 * model, voice and instructions are locked into the pass, so it cannot be used for anything else.
 */
export async function handleLiveTokenRequest(request: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
  if (!hasGemini()) return NextResponse.json({ error: "Miu AI đang tạm nghỉ, bạn quay lại sau nhé." }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const scenario = parsed.success ? await getScenario(parsed.data.scenarioId) : null;
  if (!parsed.success || !scenario) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });

  const spent = await spendAiTurn(await createClient());
  if (spent) return NextResponse.json({ error: spent }, { status: 429 });

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: "v1alpha" } });
    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        newSessionExpireTime: new Date(now + 60_000).toISOString(),
        expireTime: new Date(now + LIVE_MAX_MINUTES * 60_000).toISOString(),
        liveConnectConstraints: {
          model: LIVE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: parsed.data.voice } } },
            systemInstruction: livePrompt(scenario),
            inputAudioTranscription: { languageCodes: ["en-US"] },
            outputAudioTranscription: {},
            // The learner presses to talk and presses to send, so pauses to think never end their turn.
            realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
          },
        },
      },
    });
    if (!token.name) throw new Error("no token returned");
    return NextResponse.json({ token: token.name }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[live] token error", e);
    return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
  }
}
