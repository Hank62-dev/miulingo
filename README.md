# 🐾 MiuLingo

Web học tiếng Anh theo phong cách game: mini-game từ vựng, video phụ đề song ngữ và luyện nói 1-1 với AI (Gemini), đồng hành cùng mèo Miu.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · Zustand · TanStack Query · Supabase (Postgres, Auth, RLS) · Google Gemini API

## Chạy dự án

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
| `node scripts/cutout.mjs in.png out.webp 256` | Tách nền trắng cho ảnh minh hoạ |

### Biến môi trường

| Biến | Ghi chú |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (an toàn ở client nhờ RLS) |
| `GEMINI_API_KEY` | **Chỉ ở server.** Tạo tại https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Mặc định `gemini-3.5-flash` |
| `GEMINI_FALLBACK_MODEL` | Model dự phòng khi model chính chậm/lỗi, mặc định `gemini-3.5-flash-lite` |
| `AI_DAILY_LIMIT` | Số lượt gọi AI mỗi người mỗi ngày |

## Cơ sở dữ liệu

Schema nằm trong `supabase/migrations/`. Toàn bộ bảng bật Row Level Security. XP, xu, streak và mua đồ chỉ thay đổi qua các hàm `security definer` (`record_activity`, `buy_item`, `equip_item`, `consume_ai_quota`), nên client không thể tự cộng điểm.

**Tài khoản demo (chỉ dùng để thử nghiệm):** `demo@pinklingo.dev` / `pinklingo123`

## Cấu trúc

```
src/
├── app/
│   ├── (auth)/login        Đăng nhập / đăng ký
│   ├── (app)/              Khu vực đã đăng nhập (sidebar + Miu)
│   │   ├── home  learn  watch  speak  shop  profile  leaderboard
│   ├── actions/            Server Actions
│   ├── api/                Route handlers (AI, từ điển)
│   └── auth/               Callback OAuth & xác nhận email
├── components/  (ui, layout, mascot, games, video-player)
├── lib/         (supabase, sm2, sfx, speech, level)
└── store/       Zustand
```

## Lộ trình

- [x] Sprint 1 — Nền tảng, xác thực, theme Hồng/Trắng/Đen, mascot 2D
- [x] Sprint 2 — Từ vựng SM-2 & 4 chế độ học
- [x] Sprint 3 — Video phụ đề song ngữ, tra từ, chép chính tả
- [x] Sprint 4 — Luyện nói AI với Gemini

## Hình ảnh

- `public/images/vocab-art/` — tranh minh hoạ phong cách game tạo bằng Canva AI, đã tách nền.
- `public/images/vocab/` — ảnh tạm [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, © Microsoft) cho các từ chưa có tranh riêng.
- Mascot Miu được vẽ bằng SVG trong `src/components/mascot/`.

## Xem & Nghe (Sprint 3)

- 5 bài hội thoại nguyên bản (`supabase/seed/stories.json` → `03_stories.sql`) đọc bằng giọng máy của trình duyệt, mỗi nhân vật một giọng.
- Người học có thể thêm video YouTube riêng kèm phụ đề dán vào (SRT, VTT hoặc bản chép lời của YouTube). Nếu có `GEMINI_API_KEY`, phụ đề được tự dịch sang tiếng Việt.
- Bấm vào từ bất kỳ để tra nghĩa (`/api/dictionary`: từ vựng của app → Free Dictionary API → Gemini theo ngữ cảnh / MyMemory), lưu vào sổ tay.
- Phím tắt: Space phát/dừng, ←/→ đổi câu, R nghe lại, L lặp câu, S đổi phụ đề.
- Chép chính tả theo từng đoạn 8 câu, chấm theo từ (căn chỉnh LCS).

## Luyện nói AI, cửa hàng, xếp hạng (Sprint 4)

- 6 tình huống nhập vai (`src/lib/scenarios.ts`). Ghi âm bằng MediaRecorder → `/api/speak` → Gemini nghe trực tiếp file âm thanh, trả JSON gồm câu trả lời, bản dịch, điểm, lỗi sai, cách nói tự nhiên hơn và mẹo phát âm.
- Nút gợi ý trả về 3 câu mẫu; có thể gõ thay vì nói. Mỗi lượt gọi AI trừ quota ngày (`AI_DAILY_LIMIT`, hàm `consume_ai_quota`).
- Cửa hàng phụ kiện / bộ lông cho Miu (`supabase/seed/04_shop.sql`), mua và trang bị qua RPC `buy_item` / `equip_item`.
- Bảng xếp hạng XP 7 ngày, hồ sơ với thống kê, lịch hoạt động 12 tuần, đổi tên và mục tiêu ngày.
