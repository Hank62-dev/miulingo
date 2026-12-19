import Image from "next/image";
import Link from "next/link";
import { ComicPage } from "@/features/landing/components/comic-page";
import { HeroStage } from "@/features/landing/components/hero-stage";
import { Performer, type Who } from "@/features/landing/components/performer";
import { PlayScene } from "@/features/landing/components/play-scene";
import { Pulse, StepTitle, Wave } from "@/features/landing/components/pulse";
import { RoadScene } from "@/features/landing/components/road-scene";
import { SpeakScene } from "@/features/landing/components/speak-scene";
import { WatchScene } from "@/features/landing/components/watch-scene";
import { WordTour } from "@/features/landing/components/word-tour";
import { Logo } from "@/features/shell/components/logo";
import { ThemeButton } from "@/shared/components/theme-toggle";
import "@/features/landing/landing.css";

const BELT = [
  ["coffee", "cà phê"],
  ["bread", "bánh mì"],
  ["carrot", "cà rốt"],
  ["noodles", "mì"],
  ["egg", "quả trứng"],
  ["cheese", "phô mai"],
  ["rice", "cơm"],
];
const ENCORE: Who[] = ["dragon", "penguin", "miu", "bunny", "chick"];
const at = (beats: number) => ({ "--at": beats }) as React.CSSProperties;

export default function Landing() {
  return (
    <Pulse>
      <header className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-4">
          <ThemeButton />
          <Link href="/login" className="inline-flex h-11 items-center font-display font-bold hover:text-pink-text">
            Đăng nhập
          </Link>
        </div>
      </header>

      <main>
        <section className="flex min-h-[calc(100svh-5rem)] flex-col pt-4 text-center sm:pt-6">
          <div className="px-5">
            <h1 className="lp-enter mx-auto max-w-4xl text-balance font-display text-[2.6rem] font-extrabold leading-[1.08] sm:text-6xl lg:text-7xl">
              Học tiếng Anh, vui đúng nhịp
            </h1>
            <p className="lp-enter mx-auto mt-4 max-w-xl text-balance text-lg font-semibold text-ink-soft sm:text-xl" style={at(0.25)}>
              Chơi với từ mới, nghe hội thoại, rồi nói chuyện thật với AI. Mỗi ngày 10 phút cùng mèo Miu.
            </p>
            <div className="lp-enter mx-auto mt-6 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center" style={at(0.5)}>
              <Link
                href="/login?mode=signup"
                className="key-3d inline-flex h-14 items-center justify-center rounded-2xl bg-pink px-9 font-display text-lg font-extrabold text-white [--key-edge:#b81f55]"
              >
                Học miễn phí
              </Link>
              <Link href="/login" className="key-3d inline-flex h-14 items-center justify-center rounded-2xl bg-surface px-7 font-display text-lg font-extrabold">
                Tôi đã có tài khoản
              </Link>
            </div>
          </div>
          <HeroStage />
        </section>

        <PlayScene />
        <div className="relative -mt-px overflow-hidden bg-pink pb-6 pt-2 text-white" aria-hidden>
          <ul className="lp-belt flex w-max">
            {Array.from({ length: 4 }, () => BELT)
              .flat()
              .map(([en, vi], i) => (
                <li key={i} className="flex items-center gap-3 pr-12 font-display text-2xl font-extrabold">
                  <span className={i % 2 ? "lp-hop lp-off block" : "lp-hop block"} style={{ "--lift": "8px" } as React.CSSProperties}>
                    <Image src={`/images/vocab-art/${en}.webp`} alt="" width={112} height={112} className="h-14 w-14 object-contain" />
                  </span>
                  {en} <span className="text-[#3b0f26]">{vi}</span>
                </li>
              ))}
          </ul>
        </div>
        <WordTour />
        <Wave flip className="text-[#cfc4ff]" />
        <WatchScene />
        <Wave className="text-[var(--berry)]" />
        <SpeakScene />
        <Wave flip className="bg-[#b9efd8] text-[var(--berry)]" />
        <RoadScene />
        <Wave flip className="text-[#b9efd8]" />
        <ComicPage />
        <Wave className="text-[var(--pink)]" />
        <section className="overflow-hidden bg-pink px-5 pt-12 text-center text-white sm:pt-16">
          <StepTitle text="Vào nhịp cùng Miu nhé?" />
          <p className="mx-auto mt-4 max-w-md text-xl font-bold">Miễn phí, không quảng cáo. Chỉ cần email hoặc tài khoản Google.</p>
          <Link
            href="/login?mode=signup"
            className="key-3d mt-8 inline-flex h-16 items-center justify-center rounded-2xl bg-white px-10 font-display text-xl font-extrabold text-[#111] [--key-edge:#b81f55]"
          >
            Tạo tài khoản
          </Link>
          <div className="mx-auto mt-16 flex max-w-3xl items-end justify-center pb-6 sm:gap-6" aria-hidden>
            {ENCORE.map((who, i) => (
              <Performer key={who} who={who} off={i % 2 === 1} lift={who === "miu" ? 26 : 20} lean={(i - 2) * 3} className={who === "miu" ? "h-44 sm:h-64" : "h-[4.5rem] sm:h-36"} />
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-[var(--berry)] py-6 text-center text-sm font-semibold text-white/85">
        © {new Date().getFullYear()} MiuLingo
        <Link href="/quyen-rieng-tu" className="ml-5 inline-block py-2 underline underline-offset-4 hover:text-white">
          Quyền riêng tư
        </Link>
      </footer>
    </Pulse>
  );
}
