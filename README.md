# 🐾 MiuLingo

Web học tiếng Anh kiểu game, đi cùng mèo hồng Miu. Có mini-game từ vựng, bài học, video phụ đề song ngữ, luyện nói 1-1 với AI và một lộ trình học do AI xếp riêng cho từng ngày.

**Bản đang chạy:** https://miulingo.vercel.app

App được làm cho một người học dùng, nên quota AI miễn phí của Gemini là đủ.

## Có gì trong app

| Phần | Đường dẫn | Nội dung |
| --- | --- | --- |
| Trang chủ | `/home` | Nhiệm vụ ngày, chuỗi ngày học, thẻ "Hôm nay học gì" theo lộ trình, lời nhắc của Miu |
| Lộ trình | `/lo-trinh` | Nhập mục tiêu, số phút mỗi ngày, ngày học và độ dài (2, 4 hoặc 8 tuần). AI phân tích trình độ rồi xếp bài cho từng ngày. Bài bị lỡ tự dời sang ngày sau. Cuối tuần Miu nhận xét và xếp lại tuần kế tiếp |
| Từ vựng | `/learn` | Các bộ từ với 5 chế độ chơi: Smart Flashcard (ôn theo SM-2), Ghép cặp Siêu tốc, Bắn tỉa Âm thanh, Vua Điền khuyết, Nghe chép chính tả. Có ôn tập và sổ tay từ |
| Bài học | `/learn/lessons` | Bài ngữ pháp và mẫu câu viết bằng Markdown |
| Xem & nghe | `/watch` | Hội thoại và video YouTube có phụ đề song ngữ, lọc theo loại rồi theo cấp độ. Bấm vào từ để tra nghĩa, chép chính tả từng đoạn. Có thể tự thêm video kèm phụ đề |
| Luyện nói AI | `/speak` | Nhập vai theo tình huống: ghi âm rồi Gemini nghe, chấm điểm, sửa lỗi và gợi ý cách nói tự nhiên hơn. Lỗi sai được gom vào sổ `/speak/loi-sai` để luyện lại |
| Cửa hàng | `/shop` | Dùng xu mua phụ kiện và bộ lông cho Miu |
| Xếp hạng, hồ sơ | `/leaderboard`, `/profile` | XP 7 ngày, thống kê, lịch hoạt động 12 tuần |
| Quản trị | `/admin` | Soạn bộ từ, bài học, video và tình huống nói (có AI soạn nháp), nhập dữ liệu, nhật ký thao tác. Khoá bằng mã riêng |

Giao diện có nhiều theme (theme nào cũng có màu hồng), chế độ sáng/tối, trang trí theo mùa, và chạy được như app trên điện thoại (PWA).

## Công nghệ

- **Web:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion
- **State:** Zustand, TanStack Query
- **Dữ liệu:** Supabase (Postgres, Auth, Row Level Security)
- **AI:** Google Gemini qua `@google/genai`, có model dự phòng khi model chính lỗi hoặc quá tải
- **Test:** Vitest
- **Triển khai:** Vercel

## Chạy dự án

Dùng pnpm (không dùng npm).

```bash
pnpm install
cp .env.example .env.local   # điền khoá Supabase và GEMINI_API_KEY
pnpm dev
```

Mở http://localhost:3000.

| Lệnh | Việc |
| --- | --- |
| `pnpm dev` | Chạy môi trường phát triển |
| `pnpm build` | Build production |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit test (Vitest) |
| `pnpm exec tsc --noEmit` | Kiểm tra kiểu |
| `node scripts/cutout.mjs in.png out.webp 256` | Tách nền trắng cho ảnh minh hoạ |

### Biến môi trường

| Biến | Ghi chú |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key, dùng ở client được vì đã có RLS |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ gốc dự phòng cho link đăng nhập khi không đọc được host |
| `GEMINI_API_KEY` | **Chỉ để ở server.** Tạo tại https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Mặc định `gemini-3.5-flash` |
| `GEMINI_FALLBACK_MODEL` | Model dự phòng, mặc định `gemini-3.5-flash-lite` |
| `AI_DAILY_LIMIT` | Số lượt gọi AI mỗi người mỗi ngày, mặc định 60 |

Không có `GEMINI_API_KEY` thì app vẫn chạy, chỉ tắt các phần cần AI.

## Cơ sở dữ liệu

Schema nằm trong `supabase/migrations/`, dữ liệu mẫu trong `supabase/seed/`. Mọi bảng đều bật Row Level Security, mỗi người chỉ đọc và sửa được dữ liệu của mình.

XP, xu, chuỗi ngày và mua đồ chỉ thay đổi qua các hàm `security definer` (`record_activity`, `buy_item`, `equip_item`, `consume_ai_quota`), nên client không tự cộng điểm được.

**Tài khoản demo (chỉ để thử):** `demo@pinklingo.dev` / `pinklingo123`

## Cấu trúc

Code chia theo tính năng. Chi tiết trong [ARCHITECTURE.md](ARCHITECTURE.md).

```
src/
├── app/        Route của Next.js: page, layout, loading, route handler (mỏng)
├── features/   Mỗi tính năng một thư mục: plan, vocab, lessons, watch, speak, shop, admin...
└── shared/     Dùng chung (ui, supabase, ai, lib), không import từ features
```

## Hình ảnh

- `public/images/vocab-art/`: tranh minh hoạ phong cách game tạo bằng Canva AI, đã tách nền.
- `public/images/vocab/`: ảnh tạm [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, © Microsoft) cho các từ chưa có tranh riêng.
- `public/images/mascot/`: ảnh mèo Miu.
