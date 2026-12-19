"use server";

import { z } from "zod";
import { AdminError, requireAdmin, run } from "@/features/admin/lib/admin";
import { CEFR, isVoaArticle, pickWords, readArticleHtml, readFeed, VOA_HOST, VOA_SERIES, WORD_TOPICS } from "@/features/admin/lib/sources";

const LISTS = "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/";
const DAY = 86_400;

/** Text from one of the known hosts. A redirect elsewhere counts as a failure. */
async function getText(url: string, host: string, revalidate: number) {
  const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!r?.ok || (r.url && new URL(r.url).hostname !== host)) throw new AdminError("Nguồn tài liệu này đang không mở được. Thử lại sau hoặc chọn nguồn khác nhé.");
  return r.text();
}

/** Every word in the shared library, in lower case. Read in pages, since one read returns at most 1,000 rows. */
async function libraryWords(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]) {
  const known = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("vocabularies").select("word, decks!inner(created_by)").is("decks.created_by", null).order("id").range(from, from + 999);
    if (error) throw error;
    data.forEach((w) => known.add(w.word.trim().toLowerCase()));
    if (data.length < 1000) return known;
  }
}

const ListInput = z.object({ level: z.enum(CEFR), topic: z.string().max(60), count: z.number().int().min(5).max(60) });

/** A random handful of words of one level that the library does not have yet. */
export async function pullWordList(input: z.input<typeof ListInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { level, topic, count } = ListInput.parse(input);
    const advanced = level === "C1" || level === "C2";
    const known = WORD_TOPICS.find((t) => t.id === topic);
    const csv = await getText(LISTS + (advanced ? "octanove-vocabulary-profile-c1c2-1.0.csv" : "cefrj-vocabulary-profile-1.5.csv"), "raw.githubusercontent.com", 7 * DAY);
    const have = await libraryWords(supabase);
    const fresh = pickWords(csv, level, advanced ? undefined : known?.id).filter((w) => !have.has(w.word));
    if (!fresh.length) throw new AdminError("Kho của bạn đã có hết từ ở lựa chọn này. Đổi trình độ hoặc chủ đề nhé.");
    for (let i = fresh.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
    }
    return { words: fresh.slice(0, count), left: Math.max(0, fresh.length - count) };
  });
}

export async function listArticles(series: string) {
  return run(async () => {
    await requireAdmin();
    const found = VOA_SERIES.find((s) => s.id === series);
    if (!found) throw new AdminError("Không có chuyên mục này.");
    return readFeed(await getText(`https://${VOA_HOST}/api/${found.id}`, VOA_HOST, DAY));
  });
}

export async function pullArticle(url: string) {
  return run(async () => {
    await requireAdmin();
    if (!isVoaArticle(url)) throw new AdminError("Link bài đọc không hợp lệ.");
    const text = readArticleHtml(await getText(url, VOA_HOST, DAY));
    if (text.length < 300) throw new AdminError("Bài này không có phần chữ để đọc. Chọn bài khác nhé.");
    return text.slice(0, 60_000);
  });
}
