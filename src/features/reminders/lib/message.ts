/** What waits for the learner today. */
export type Waiting = { streak: number; cards: number; mistakes: number };

export type PushMessage = { title: string; body: string; url: string };

/** One reminder, the best reason to come back first. It never holds a name: it can show on a locked or shared screen. */
export function reminderMessage({ streak, cards, mistakes }: Waiting): PushMessage {
  const title = streak > 1 ? `Giữ chuỗi ${streak} ngày nhé!` : "Tới giờ học với Miu rồi";
  const due = [cards > 0 && `${cards} từ`, mistakes > 0 && `${mistakes} lỗi nói`].filter(Boolean).join(" và ");
  if (due) return { title, body: `${due} đang chờ bạn ôn lại.`, url: "/learn/review" };
  return { title, body: "Miu trộn sẵn một bài 5 phút cho bạn rồi.", url: "/learn/5-phut" };
}

/** Hours to choose from, every half hour. The database accepts the same range. */
export const REMINDER_TIMES = Array.from({ length: 36 }, (_, i) => `${String(5 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export const DEFAULT_TIME = "20:00";
