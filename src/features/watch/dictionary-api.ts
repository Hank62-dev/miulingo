import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { needsActivation } from "@/features/auth/lib/activation";
import { watchRequest } from "@/features/security/lib/watch";
import { spendAiTurn } from "@/features/plan/lib/quota";
import { generateJson, hasGemini } from "@/shared/ai/gemini";

export type DictionaryEntry = {
  word: string;
  phonetic: string | null;
  partOfSpeech: string | null;
  meaningVi: string | null;
  definitionEn: string | null;
  example: string | null;
  audioUrl: string | null;
};

const Query = z.object({ word: z.string().trim().min(1).max(40).regex(/^[A-Za-z' -]+$/), context: z.string().max(300).optional() });

// Small in-process cache; dictionary answers rarely change.
const cache = new Map<string, DictionaryEntry>();

type FreeDictEntry = {
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[];
};

async function freeDictionary(word: string) {
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
    if (!r.ok) return null;
    const [e] = (await r.json()) as FreeDictEntry[];
    const meaning = e.meanings?.[0];
    return {
      phonetic: e.phonetic ?? e.phonetics?.find((p) => p.text)?.text ?? null,
      audioUrl: e.phonetics?.find((p) => p.audio)?.audio || null,
      partOfSpeech: meaning?.partOfSpeech ?? null,
      definitionEn: meaning?.definitions[0]?.definition ?? null,
      example: meaning?.definitions.find((d) => d.example)?.example ?? null,
    };
  } catch {
    return null;
  }
}

async function translateFallback(word: string) {
  try {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|vi`, {
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { responseData?: { translatedText?: string } };
    const t = j.responseData?.translatedText?.trim();
    return t && t.toLowerCase() !== word.toLowerCase() ? t : null;
  } catch {
    return null;
  }
}

function lemmaCandidates(w: string) {
  const c = new Set([w]);
  if (w.endsWith("ies")) c.add(w.slice(0, -3) + "y");
  if (w.endsWith("es")) c.add(w.slice(0, -2));
  if (w.endsWith("s")) c.add(w.slice(0, -1));
  if (w.endsWith("ed")) {
    c.add(w.slice(0, -2));
    c.add(w.slice(0, -1));
  }
  if (w.endsWith("ing")) {
    c.add(w.slice(0, -3));
    c.add(w.slice(0, -3) + "e");
  }
  return [...c];
}

export async function handleDictionaryRequest(request: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [locked, waiting] = await Promise.all([watchRequest(request, "dictionary"), needsActivation()]);
  if (locked) return locked;
  if (waiting) return NextResponse.json({ error: "activation required" }, { status: 403 });
  const parsed = Query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "invalid word" }, { status: 400 });
  const word = parsed.data.word.toLowerCase().replace(/’/g, "'");
  const context = parsed.data.context;
  // The free sources do not depend on the sentence, so one answer per word is cached.
  const key = word;
  if (cache.has(key)) return NextResponse.json(cache.get(key));

  // 1. Our own curated vocabulary.
  const supabase = await createClient();
  const { data: own } = await supabase
    .from("vocabularies")
    .select("word, phonetic, part_of_speech, meaning_vi, example_en, audio_url")
    .in("word", lemmaCandidates(word))
    .limit(1)
    .maybeSingle();

  const free = await freeDictionary(word);
  let meaningVi = own?.meaning_vi ?? null;
  let partOfSpeech = own?.part_of_speech ?? free?.partOfSpeech ?? null;

  // 2. A free translator; 3. Gemini only when the free sources have nothing, and that counts as one AI turn.
  meaningVi ??= await translateFallback(word);
  if (!meaningVi && hasGemini() && !(await spendAiTurn(supabase))) {
    try {
      const g = await generateJson<{ meaning_vi: string; part_of_speech: string }>({
        system: "You are a concise English–Vietnamese dictionary for learners.",
        contents: `Word: "${word}"${context ? `\nSentence: "${context}"` : ""}\nGive the Vietnamese meaning that fits this sentence (max 8 words) and the part of speech in English (noun, verb, adjective, adverb, phrase...).`,
        schema: {
          type: "object",
          properties: { meaning_vi: { type: "string" }, part_of_speech: { type: "string" } },
          required: ["meaning_vi", "part_of_speech"],
        },
        temperature: 0.1,
      });
      meaningVi = g.meaning_vi;
      partOfSpeech ??= g.part_of_speech;
    } catch {}
  }

  const entry: DictionaryEntry = {
    word,
    phonetic: own?.phonetic ?? free?.phonetic ?? null,
    partOfSpeech,
    meaningVi,
    definitionEn: free?.definitionEn ?? null,
    example: own?.example_en ?? free?.example ?? null,
    audioUrl: own?.audio_url ?? free?.audioUrl ?? null,
  };
  if (cache.size > 2000) cache.clear();
  // A word without a meaning (no turns left, a source was down) is tried again next time.
  if (meaningVi) cache.set(key, entry);
  return NextResponse.json(entry, { headers: { "Cache-Control": meaningVi ? "private, max-age=86400" : "no-store" } });
}
