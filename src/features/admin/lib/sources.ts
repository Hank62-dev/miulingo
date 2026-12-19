/** Free material the admin can pull in with one click. Parsing only; fetching is in sources-actions.ts. */

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Cefr = (typeof CEFR)[number];
export const CEFR_VI: Record<Cefr, string> = { A1: "A1, mới bắt đầu", A2: "A2, cơ bản", B1: "B1, trung cấp", B2: "B2, trung cấp cao", C1: "C1, nâng cao", C2: "C2, thành thạo" };

/** Topics as the CEFR-J list names them (levels A1 to B2 only), with the Vietnamese shown to the admin. */
export const WORD_TOPICS = [
  { id: "Work and Jobs", vi: "Công việc" },
  { id: "Education", vi: "Trường học" },
  { id: "Objects and rooms", vi: "Đồ vật và phòng ốc" },
  { id: "News, lifestyles and current affairs", vi: "Tin tức và đời sống" },
  { id: "Things in the town, shops and shopping", vi: "Phố xá và mua sắm" },
  { id: "Food and drink", vi: "Đồ ăn thức uống" },
  { id: "Travel and services vocab", vi: "Du lịch" },
  { id: "Hobbies and pastimes", vi: "Sở thích" },
  { id: "Family life", vi: "Gia đình" },
  { id: "Clothes", vi: "Quần áo" },
  { id: "Books and literature", vi: "Sách và văn học" },
  { id: "Media", vi: "Truyền thông" },
] as const;

/** VOA Learning English series whose items are mostly articles with text. */
export const VOA_SERIES = [
  { id: "zmmpql-vomx-tpey-_q", vi: "Sức khoẻ & Đời sống" },
  { id: "zmg_pl-vomx-tpeymtm", vi: "Khoa học & Công nghệ" },
  { id: "ztmp_l-vomx-tpek-__", vi: "Giáo dục" },
  { id: "zmypyl-vomx-tpeyry_", vi: "Thành ngữ và câu chuyện" },
  { id: "zyg__l-vomx-tpetmty", vi: "Truyện ngắn Mỹ" },
  { id: "zpyp_l-vomx-tpe_rym", vi: "Văn hoá & Nghệ thuật" },
  { id: "z_gjqyl-vomx-tpevmrov", vi: "Mẹo học tập" },
] as const;

export const VOA_HOST = "learningenglish.voanews.com";
const ARTICLE = /^https:\/\/learningenglish\.voanews\.com\/a\/[a-z0-9-]+\/\d+\.html$/i;
/** An article page (its address carries a title; audio-only items have just a number). */
export const isVoaArticle = (url: string) => ARTICLE.test(url);

export type ListWord = { word: string; pos: string };
export type Article = { title: string; url: string; date: string | null };

/** One CSV line: quoted fields may hold commas and doubled quotes. */
function cells(line: string) {
  const out: string[] = [];
  for (const m of line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)) out.push((m[1]?.replace(/""/g, '"') ?? m[2] ?? "").trim());
  return out;
}

const USEFUL = new Set(["noun", "verb", "adjective", "adverb", "preposition"]);

/** Words of one level (and topic) from a CEFR-J or Octanove list, without function words, names or repeats. */
export function pickWords(csv: string, level: Cefr, topic?: string): ListWord[] {
  const seen = new Set<string>();
  const out: ListWord[] = [];
  for (const line of csv.split(/\r?\n/).slice(1)) {
    const [head, pos, cefr, ...topics] = cells(line);
    if (cefr !== level || !USEFUL.has(pos)) continue;
    if (topic && topics[0]?.toLowerCase() !== topic.toLowerCase()) continue;
    // "grey/gray": the first spelling stands for all.
    const word = head.split("/")[0].trim();
    if (word.length < 3 || /[A-Z.]/.test(word) || seen.has(word)) continue;
    seen.add(word);
    out.push({ word, pos });
  }
  return out;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const unescapeHtml = (s: string) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

/** Articles in a VOA feed, newest first; items that are only audio or video are left out. */
export function readFeed(xml: string): Article[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const get = (tag: string) => unescapeHtml(item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1].replace(/^<!\[CDATA\[|\]\]>$/g, "").trim() ?? "");
    const url = get("link");
    const at = Date.parse(get("pubDate"));
    return isVoaArticle(url) ? [{ title: get("title"), url, date: Number.isNaN(at) ? null : new Date(at).toISOString() }] : [];
  });
}

/** The readable text of a VOA article page: its paragraphs and headings, without players, menus or comments. */
export function readArticleHtml(html: string): string {
  const from = html.indexOf('class="wsw"');
  if (from < 0) return "";
  const end = html.indexOf('id="comments"', from);
  const body = html.slice(from, end < 0 ? undefined : end).split('class="footer-toolbar"')[0];
  return [...body.matchAll(/<(p|h[2-4]|li)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)]
    .map(([, , inner]) => unescapeHtml(inner.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim())
    .filter((t) => /[a-z]/i.test(t) && !/^(No media source|The code has been copied|Embed|share)/i.test(t))
    .join("\n\n");
}
