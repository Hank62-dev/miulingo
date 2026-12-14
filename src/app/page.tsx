import Link from "next/link";
import { ArrowRight, BookOpen, Clapperboard, Flame, MessageCircleHeart, ShoppingBag, Sparkles, Trophy } from "lucide-react";
import { Logo } from "@/features/shell/components/logo";
import { ThemeButton } from "@/shared/components/theme-toggle";
import { LandingMascot } from "@/features/landing/components/landing-mascot";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Từ vựng là trò chơi",
    body: "Flashcard ôn tập ngắt quãng SM-2, cộng thêm Ghép cặp siêu tốc, Bắn tỉa âm thanh và Vua điền khuyết.",
    accent: "bg-pink text-white",
  },
  {
    icon: Clapperboard,
    title: "Tắm ngôn ngữ qua video",
    body: "Phụ đề Anh–Việt chạy theo từng câu. Chạm vào từ bất kỳ để tra nghĩa và lưu vào sổ tay.",
    accent: "bg-obsidian text-white dark:bg-white dark:text-obsidian",
  },
  {
    icon: MessageCircleHeart,
    title: "Nói chuyện với AI",
    body: "Gọi cà phê, phỏng vấn xin việc, hỏi đường… AI đóng vai, sửa lỗi ngữ pháp và gợi ý cách nói tự nhiên.",
    accent: "bg-pink-soft text-ink",
  },
];

export default function Landing() {
  return (
    <div className="bg-dots min-h-dvh">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-3">
          <ThemeButton />
          <Link href="/login" className="hidden font-display font-bold hover:text-pink sm:inline">
            Đăng nhập
          </Link>
          <Link
            href="/login?mode=signup"
            className="inline-flex h-11 items-center rounded-2xl border-2 border-line bg-obsidian px-4 font-display font-bold text-white shadow-brut-pink transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none dark:bg-white dark:text-obsidian"
          >
            Học miễn phí
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div>
            <span className="chip bg-pink-soft">
              <Sparkles className="h-3.5 w-3.5 text-pink" /> Học tiếng Anh kiểu mới
            </span>
            <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.05] sm:text-6xl">
              Học tiếng Anh
              <br />
              như <span className="relative inline-block text-pink">chơi game<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden><path d="M2 8 Q50 2 100 7 T198 5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg></span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-ink-soft">
              Mini-game từ vựng, video phụ đề song ngữ và gia sư AI luyện nói 1-1. Mỗi ngày 10 phút cùng mèo Miu, giữ lửa chuỗi ngày học và
              thăng hạng.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login?mode=signup"
                className="inline-flex h-14 items-center gap-2 rounded-2xl border-2 border-line bg-pink px-7 font-display text-lg font-bold text-white shadow-brut-lg transition-transform active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
              >
                Bắt đầu ngay <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-14 items-center rounded-2xl border-2 border-line bg-surface px-7 font-display text-lg font-bold shadow-brut transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                Tôi đã có tài khoản
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 text-sm font-bold text-ink-soft">
              <span className="flex items-center gap-1.5"><Flame className="h-4 w-4 fill-pink text-pink" /> Chuỗi ngày học</span>
              <span className="flex items-center gap-1.5"><Trophy className="h-4 w-4 text-gold" /> Thành tích từng tuần</span>
              <span className="flex items-center gap-1.5"><ShoppingBag className="h-4 w-4 text-pink" /> Sắm đồ cho Miu</span>
            </div>
          </div>
          <LandingMascot />
        </section>

        <section className="border-y-2 border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-6 px-5 py-16 md:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="card p-6">
                <span className={`grid h-14 w-14 place-items-center rounded-2xl border-2 border-line ${f.accent}`}>
                  <f.icon className="h-7 w-7" strokeWidth={2.5} />
                </span>
                <h2 className="mt-5 font-display text-xl font-extrabold">{f.title}</h2>
                <p className="mt-2 text-ink-soft">{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 text-center">
          <h2 className="font-display text-4xl font-extrabold"><span className="inline-flex items-center gap-2">Sẵn sàng giữ lửa chưa? <Flame className="h-9 w-9 fill-pink text-pink" /></span></h2>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">Miễn phí. Không quảng cáo. Chỉ cần một tài khoản Google hoặc email.</p>
          <Link
            href="/login?mode=signup"
            className="mt-8 inline-flex h-14 items-center gap-2 rounded-2xl border-2 border-line bg-obsidian px-8 font-display text-lg font-bold text-white shadow-brut-pink transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none dark:bg-white dark:text-obsidian"
          >
            Tạo tài khoản miễn phí <ArrowRight className="h-5 w-5" />
          </Link>
        </section>
      </main>

      <footer className="border-t-2 border-line py-8 text-center text-sm font-semibold text-muted">
        © {new Date().getFullYear()} MiuLingo · Học vui mỗi ngày
      </footer>
    </div>
  );
}
