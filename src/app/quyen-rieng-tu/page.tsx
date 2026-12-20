import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/features/shell/components/logo";
import { ThemeButton } from "@/shared/components/theme-toggle";

export const metadata: Metadata = {
  title: "Quyền riêng tư",
  description: "MiuLingo lưu những gì của bạn, dùng để làm gì và cách yêu cầu xóa.",
};

const CONTACT = "hihi.admin6226@gmail.com";

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "Miu lưu những gì",
    items: [
      "Tài khoản: email, tên hiển thị và ảnh đại diện. Nếu đăng nhập bằng Google, Miu chỉ nhận ba thứ này từ Google, không đọc được thư, danh bạ hay tệp của bạn.",
      "Việc học: điểm, xu, chuỗi ngày, từ đã học, bài đã làm, video đã xem, lộ trình và kết quả kiểm tra trình độ.",
      "Luyện nói: nội dung chữ của cuộc trò chuyện, điểm và các câu cần sửa.",
      "An ninh: số lần gọi tính năng AI và tra từ, kèm địa chỉ IP, để phát hiện tài khoản phá hoại. Phần này tự xóa sau 30 ngày. Tài khoản gọi quá nhiều trong một phút có thể bị tạm khóa.",
      "Nhắc học: nếu bạn bật, Miu lưu giờ nhắc và địa chỉ nhận thông báo của trình duyệt. Tắt nhắc học thì địa chỉ đó bị xóa.",
      "Điều Miu nhớ: vài ghi chú về bạn để trò chuyện hợp hơn. Bạn xem và xóa được trong trang Hồ sơ.",
    ],
  },
  {
    title: "Micro và camera",
    items: [
      "Giọng nói được gửi tới Google Gemini để Miu nghe và trả lời. MiuLingo không lưu bản ghi âm.",
      "Hình từ camera chỉ hiện trên máy bạn khi gọi, không được gửi đi và không được lưu.",
      "Khi luyện nói đuổi theo video, một số trình duyệt gửi giọng nói tới dịch vụ nhận giọng của chính trình duyệt đó.",
    ],
  },
  {
    title: "Ai nhận được dữ liệu",
    items: [
      "Supabase giữ tài khoản và dữ liệu học. Vercel chạy trang web.",
      "Google Gemini nhận tin nhắn, giọng nói và một phần thông tin học tập khi bạn dùng tính năng AI. Google có thể dùng nội dung này để cải thiện dịch vụ của họ, nên đừng kể với Miu thông tin nhạy cảm như mật khẩu, số giấy tờ hay số thẻ.",
      "Khi bạn tra từ, từ đó được gửi tới dịch vụ từ điển và dịch. Video được phát từ YouTube.",
      "Quản trị viên MiuLingo xem được email, tên, tiến độ học và các câu cần sửa khi bạn luyện nói theo chủ đề, để hỗ trợ bạn. Để giữ an toàn, quản trị viên xem được cả địa chỉ IP, và tên hiển thị của bạn có thể nằm trong tin cảnh báo gửi qua Discord.",
      "Thông báo nhắc học đi qua dịch vụ thông báo của trình duyệt bạn dùng, như Google, Apple, Mozilla hay Microsoft. Nội dung được mã hóa nên họ không đọc được.",
      "MiuLingo không bán dữ liệu và không đặt quảng cáo.",
    ],
  },
  {
    title: "Cookie và bộ nhớ trình duyệt",
    items: ["Cookie dùng để giữ bạn đăng nhập. Bộ nhớ trình duyệt ghi các lựa chọn như giao diện, âm thanh và phụ đề."],
  },
  {
    title: "Xem và xóa dữ liệu",
    items: [
      "Dữ liệu được giữ khi tài khoản còn tồn tại. Muốn xem hoặc xóa tài khoản cùng dữ liệu học, hãy gửi thư từ email đã đăng ký tới địa chỉ bên dưới.",
      "Bạn cũng có thể gỡ quyền của MiuLingo trong phần bảo mật của tài khoản Google.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <header className="mx-auto flex h-20 w-full max-w-3xl items-center justify-between px-5">
        <Link href="/" aria-label="Về trang chủ MiuLingo">
          <Logo />
        </Link>
        <ThemeButton />
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pb-20 pt-6">
        <div className="flex items-end justify-between gap-4 border-b-2 border-ink">
          <div className="pb-8">
            <h1 className="text-balance font-display text-4xl font-extrabold leading-tight sm:text-5xl">Quyền riêng tư</h1>
            <p className="mt-3 max-w-md text-lg font-semibold text-ink-soft">MiuLingo lưu gì của bạn, dùng để làm gì và cách yêu cầu xóa.</p>
          </div>
          <Image src="/images/mascot/miu-wave.webp" alt="" width={576} height={720} priority className="h-28 w-auto shrink-0 object-contain sm:h-40" />
        </div>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="font-display text-2xl font-extrabold">{s.title}</h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 leading-relaxed marker:text-pink">
              {s.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="mt-10">
          <h2 className="font-display text-2xl font-extrabold">Liên hệ</h2>
          <p className="mt-4 leading-relaxed">
            Gửi thư tới{" "}
            <a href={`mailto:${CONTACT}`} className="break-all font-bold text-pink-text underline underline-offset-4">
              {CONTACT}
            </a>
            . Khi chính sách này thay đổi, ngày cập nhật bên dưới cũng đổi theo.
          </p>
          <p className="mt-6 text-sm font-semibold text-ink-soft">Cập nhật ngày 20/12/2026</p>
        </section>
      </main>
    </>
  );
}
