import { BookOpen, GraduationCap, Headphones, Sparkles, Trophy } from "lucide-react";
import { PageHero } from "./page-hero";

/**
 * The fixed headers of the main tabs. The pages and their loading.tsx share them,
 * so the title and Miu are already in place while the page's data loads.
 */
type HeroProps = { children?: React.ReactNode; mascotMessage?: string };

export function LearnHero({ children, mascotMessage = "Chọn bộ từ nào ta?" }: HeroProps) {
  return (
    <PageHero
      tint="pink"
      eyebrow={
        <>
          <BookOpen className="h-4 w-4" /> Từ vựng
        </>
      }
      title={
        <>
          Mỗi ngày một <span className="text-pink">bộ từ</span> mới!
        </>
      }
      subtitle="Chọn một bộ từ có hình minh hoạ, học bằng flashcard rồi luyện lại với các mini-game siêu tốc."
      mascot="wave"
      mascotMessage={mascotMessage}
    >
      {children}
    </PageHero>
  );
}

export function LessonsHero({ children }: HeroProps) {
  return (
    <PageHero
      tint="lilac"
      eyebrow={
        <>
          <GraduationCap className="h-4 w-4" /> Bài giảng
        </>
      }
      title="Hiểu chắc, dùng đúng"
      subtitle="Bài học ngắn về ngữ pháp, phát âm và giao tiếp. Mỗi bài có ví dụ và câu hỏi tự luyện ở cuối."
      mascot="thinking"
    >
      {children}
    </PageHero>
  );
}

export function WatchHero({ children }: HeroProps) {
  return (
    <PageHero
      tint="lilac"
      eyebrow={
        <>
          <Headphones className="h-4 w-4" /> Xem & Nghe
        </>
      }
      title={
        <>
          Nghe hội thoại, <span className="text-[#8b6cff]">bắt trọn từng chữ</span>
        </>
      }
      subtitle="Phụ đề song ngữ chạy theo giọng đọc. Chạm vào từ bất kỳ để tra nghĩa, rồi thử sức với chép chính tả."
      mascot="listening"
      mascotMessage="Đeo tai nghe vào nào!"
    >
      {children}
    </PageHero>
  );
}

export function SpeakHero({ children }: HeroProps) {
  return (
    <PageHero
      tint="mint"
      eyebrow={
        <>
          <Sparkles className="h-4 w-4" /> Miu AI
        </>
      }
      title={
        <>
          Luyện nói <span className="text-[#22b07d]">cùng Miu</span>
        </>
      }
      subtitle="Nhắn tin, gửi tin thoại hay gọi video với Miu bằng tiếng Anh. Tám chuyện tự do hoặc nhập vai theo tình huống, Miu sửa lỗi cho bạn."
      mascot="talking"
      mascotMessage="Let's talk!"
    >
      {children}
    </PageHero>
  );
}

export function LeaderboardHero({ children }: HeroProps) {
  return (
    <PageHero
      tint="peach"
      eyebrow={
        <>
          <Trophy className="h-4 w-4" /> Thành tích
        </>
      }
      title={
        <>
          Bạn so với <span className="text-[#ff9f2e]">chính mình</span>
        </>
      }
      subtitle="Tuần này so với tuần trước, và những kỷ lục bạn đã lập. Mỗi tuần chỉ cần hơn tuần trước một chút."
      art={
        <div className="relative hidden h-36 w-36 shrink-0 place-items-center sm:grid" aria-hidden>
          <span className="absolute inset-0 rounded-full border-2 border-line bg-[#ffd98a] shadow-brut" />
          <Trophy className="relative h-16 w-16 fill-[#ffe9a8] text-[#b8860b]" strokeWidth={2} />
        </div>
      }
    >
      {children}
    </PageHero>
  );
}
