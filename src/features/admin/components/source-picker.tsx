"use client";

import { useState } from "react";
import { Download, ExternalLink, ListPlus, Loader2, Newspaper } from "lucide-react";
import { CEFR, CEFR_VI, VOA_SERIES, WORD_TOPICS, type Article, type Cefr } from "@/features/admin/lib/sources";
import { listArticles, pullArticle, pullWordList } from "@/features/admin/sources-actions";
import { Btn, Field, Select, useAdminAction } from "./ui";
import { cn } from "@/shared/lib/utils";

/** Material ready for the AI: its text, a note for the AI and where it came from. */
export type Pulled = { text: string; hint: string; source: string };

const LINKS = [
  { href: "https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/The_Oxford_3000_by_CEFR_level.pdf", label: "Oxford 3000 theo trình độ", note: "File PDF, tải về rồi kéo vào ô tải file" },
  { href: "https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000", label: "Oxford 3000/5000 trên web", note: "Lọc theo trình độ, chép danh sách rồi dán" },
  { href: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions", label: "Đề mẫu IELTS chính thức", note: "Đề mẫu từng kỹ năng" },
  { href: "https://www.ets.org/toeic/test-takers/prepare.html", label: "Tài liệu ôn TOEIC của ETS", note: "Đề mẫu từ nơi ra đề" },
];

const DECK_LEVEL: Record<Cefr, string> = { A1: "Beginner", A2: "Beginner", B1: "Intermediate", B2: "Intermediate", C1: "Advanced", C2: "Advanced" };

/** Places to get vocabulary from. Two of them are pulled straight into the form; the rest open in a new tab. */
export function SourcePicker({ onPulled }: { onPulled: (p: Pulled) => void }) {
  return (
    <section aria-labelledby="sources" className="border-t-2 border-line/10 pt-7">
      <h2 id="sources" className="font-display text-xl font-extrabold">
        Chưa có tài liệu? Lấy sẵn ở đây
      </h2>
      <p className="mt-1 max-w-2xl text-sm font-semibold text-ink-soft">Bấm lấy là nội dung tự điền vào ô bên trên. Bạn xem lại, sửa nếu muốn, rồi mới cho AI phân tích.</p>
      <div className="mt-5 grid gap-8 lg:grid-cols-2 lg:gap-10">
        <WordList onPulled={onPulled} />
        <Reading onPulled={onPulled} />
      </div>

      <h3 className="mt-8 font-display font-extrabold">Trang ngoài để tự tải</h3>
      <ul className="mt-2 grid gap-x-10 sm:grid-cols-2">
        {LINKS.map((l) => (
          <li key={l.href} className="border-b-2 border-line/10">
            <a href={l.href} target="_blank" rel="noreferrer" className="group flex min-h-14 items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block font-bold underline decoration-pink/40 decoration-2 underline-offset-4 group-hover:text-pink">{l.label}</span>
                <span className="block text-xs font-semibold text-muted">{l.note}</span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted group-hover:text-pink" aria-label="Mở ở tab mới" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WordList({ onPulled }: { onPulled: (p: Pulled) => void }) {
  const { pending, exec } = useAdminAction();
  const [f, setF] = useState<{ level: Cefr; topic: string; count: number }>({ level: "A2", topic: "", count: 20 });
  // The C1/C2 list has no topics.
  const noTopics = f.level === "C1" || f.level === "C2";
  const topic = noTopics ? "" : f.topic;
  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-lg font-extrabold">
        <ListPlus className="h-5 w-5 text-pink" aria-hidden /> Từ vựng theo trình độ
      </h3>
      <p className="mt-1 text-sm font-semibold text-ink-soft">Gần 10.000 từ xếp từ A1 đến C2. Chỉ lấy từ chưa có trong kho của bạn.</p>
      <form
        className="mt-3 grid grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          exec(
            () => pullWordList({ ...f, topic }),
            (d) => `Đã lấy ${d?.words.length ?? 0} từ mới${d?.left ? `, nguồn còn ${d.left.toLocaleString("vi-VN")} từ` : ""}`,
            (d) =>
              d &&
              onPulled({
                text: d.words.map((w) => `${w.word} (${w.pos})`).join("\n"),
                hint: `Dùng đúng các từ này với từ loại đã ghi, không thêm từ khác. Trình độ ${f.level}, xếp vào ${DECK_LEVEL[f.level]}.`,
                source: `danh sách ${f.level} (${noTopics ? "Octanove" : "CEFR-J"})`,
              }),
          );
        }}
      >
        <Field label="Trình độ">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as Cefr })} options={CEFR.map((l) => ({ value: l, label: CEFR_VI[l] }))} />
        </Field>
        <Field label="Số từ">
          <Select value={String(f.count)} onChange={(e) => setF({ ...f, count: Number(e.target.value) })} options={[10, 20, 30, 40, 60].map((n) => ({ value: String(n), label: `${n} từ` }))} />
        </Field>
        <Field label="Chủ đề" className="col-span-2">
          <Select
            value={topic}
            disabled={noTopics}
            onChange={(e) => setF({ ...f, topic: e.target.value })}
            options={[{ value: "", label: noTopics ? "Mức này không chia chủ đề" : "Trộn mọi chủ đề" }, ...WORD_TOPICS.map((t) => ({ value: t.id, label: t.vi }))]}
          />
        </Field>
        <div className="col-span-2">
          <Btn busy={pending}>
            {!pending && <Download className="h-4 w-4" />} Lấy từ
          </Btn>
        </div>
      </form>
      <p className="mt-3 text-xs font-semibold text-muted">
        Nguồn: The CEFR-J Wordlist 1.5 (Yukio Tono, TUFS) và{" "}
        <a href="https://github.com/openlanguageprofiles/olp-en-cefrj" target="_blank" rel="noreferrer" className="underline hover:text-pink">
          Octanove Vocabulary Profile
        </a>{" "}
        (CC BY-SA 4.0).
      </p>
    </div>
  );
}

function Reading({ onPulled }: { onPulled: (p: Pulled) => void }) {
  const list = useAdminAction();
  const read = useAdminAction();
  const [series, setSeries] = useState("");
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [opening, setOpening] = useState("");
  const open = (id: string) => {
    setSeries(id);
    setArticles(null);
    list.exec(() => listArticles(id), undefined, (a) => setArticles(a ?? []));
  };
  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-lg font-extrabold">
        <Newspaper className="h-5 w-5 text-pink" aria-hidden /> Bài đọc VOA Learning English
      </h3>
      <p className="mt-1 text-sm font-semibold text-ink-soft">Bài báo viết bằng tiếng Anh dễ. Chọn một bài, AI sẽ rút từ đáng học ra.</p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Chuyên mục">
        {VOA_SERIES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={series === s.id}
            disabled={list.pending}
            onClick={() => open(s.id)}
            className={cn("h-9 rounded-full border-2 px-3.5 text-sm font-extrabold disabled:opacity-60", series === s.id ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft hover:text-ink")}
          >
            {s.vi}
          </button>
        ))}
      </div>
      {list.pending && (
        <p className="mt-4 flex items-center gap-2 text-sm font-bold text-ink-soft" role="status">
          <Loader2 className="h-4 w-4 animate-spin text-pink" /> Đang lấy danh sách bài…
        </p>
      )}
      {articles && (
        <ul className="mt-3 max-h-72 divide-y-2 divide-line/10 overflow-y-auto border-y-2 border-line/10">
          {articles.length === 0 && <li className="py-4 text-sm font-semibold text-ink-soft">Chuyên mục này chưa có bài nào dạng chữ.</li>}
          {articles.map((a) => (
            <li key={a.url}>
              <button
                type="button"
                disabled={read.pending}
                onClick={() => {
                  setOpening(a.url);
                  read.exec(
                    () => pullArticle(a.url),
                    `Đã lấy bài “${a.title}”`,
                    (text) =>
                      text &&
                      onPulled({
                        text: `${a.title}\n\n${text}`,
                        hint: "Chọn 10 đến 20 từ và cụm từ đáng học nhất trong bài. Tự viết câu ví dụ mới, không chép câu trong bài.",
                        source: `VOA: ${a.title}`,
                      }),
                  );
                }}
                className="group flex min-h-12 w-full items-center gap-3 py-2 pr-2 text-left disabled:opacity-60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold group-hover:text-pink">{a.title}</span>
                  {a.date && <span className="block text-xs font-semibold text-muted">{new Date(a.date).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</span>}
                </span>
                {read.pending && opening === a.url ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-pink" /> : <Download className="h-4 w-4 shrink-0 text-muted group-hover:text-pink" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
