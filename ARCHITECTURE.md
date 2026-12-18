# Kiến trúc MiuLingo

Code chia **theo tính năng** (feature-based): mọi thứ của một tính năng nằm chung một thư mục.
Muốn sửa Luyện nói AI thì mở `src/features/speak/`, không phải đi tìm ở năm chỗ khác nhau.

```
src/
├── app/          Route của Next.js. Chỉ đọc dữ liệu và ghép component, không chứa logic.
├── features/     Các tính năng. Code thật nằm ở đây.
├── shared/       Đồ dùng chung, không biết gì về tính năng nào.
└── proxy.ts      Chạy trước mọi request: làm mới phiên đăng nhập, chặn trang khi chưa đăng nhập.
supabase/
├── migrations/   Bảng, quyền (RLS) và hàm SQL. Mỗi lần đổi cơ sở dữ liệu là một file mới.
└── seed/         Dữ liệu mẫu: bộ từ, video, cửa hàng...
```

## Ba quy tắc

1. **`app/` mỏng.** File `page.tsx` lấy dữ liệu rồi đưa cho component trong `features/`.
   File `route.ts` chỉ gọi sang hàm xử lý của feature (ví dụ `app/api/speak/route.ts` gọi `features/speak/api.ts`).
2. **`shared/` không import `features/`.** Nếu một file dùng chung cần đến tính năng, nó không còn là dùng chung:
   chuyển nó vào feature.
3. **Feature dùng feature khác qua đúng file cần dùng**, ví dụ `speak` dùng `@/features/mascot/components/mascot`.
   Đừng sao chép code sang.

## Bên trong một feature

Thư mục nào không cần thì không có.

| Thư mục / file | Chứa gì | Chạy ở đâu |
|---|---|---|
| `components/` | Giao diện React của tính năng | Trình duyệt (có `"use client"`) hoặc máy chủ |
| `lib/` | Logic thuần, kiểu dữ liệu, truy vấn đọc dữ liệu. Có test `*.test.ts` đi kèm | Tuỳ file |
| `actions.ts` | **Server Actions** (`"use server"`): mọi thao tác **ghi** dữ liệu, gọi từ form hoặc nút bấm | Máy chủ |
| `api.ts` | Hàm xử lý cho route API (khi cần trả dữ liệu từng phần, nhận file...) | Máy chủ |
| `store/` | Trạng thái phía trình duyệt (Zustand) | Trình duyệt |

## Các feature

| Feature | Làm gì | Trang dùng nó |
|---|---|---|
| `vocab` | Bộ từ, flashcard, 5 trò chơi, lặp lại ngắt quãng (SM-2), từ yếu, sổ tay từ | `/learn/**` |
| `lessons` | Hiển thị bài giảng viết bằng Markdown | `/learn/lessons/**` |
| `watch` | Xem video phụ đề song ngữ, chép chính tả, tra từ, nhập video | `/watch/**`, `/api/dictionary` |
| `speak` | Nhập vai nói chuyện với Miu AI, chấm điểm, sổ lỗi sai | `/speak/**`, `/api/speak` |
| `plan` | Lộ trình học: AI đọc mục tiêu và tình hình học, chọn bài có thật cho từng tuần; `schedule.ts` chia vào từng ngày; tự đánh dấu khi học xong; `rollover.ts` dời việc bị lỡ; cuối tuần AI xem lại và xếp lại tuần sau; `placement.ts` bài kiểm tra trình độ thích ứng (ngân hàng câu trong `placement-bank.ts`); mục "Còn thiếu" cho AI soạn bản nháp (`content_drafts`), duyệt ở `/admin/drafts`, bài đã đăng tự vào lộ trình | `/lo-trinh`, `/lo-trinh/kiem-tra`, thẻ "Hôm nay học gì" ở `/home` |
| `progress` | XP, cấp độ, chuỗi ngày học, màn hình kết thúc buổi học (`game-shell`) | Mọi trò chơi và buổi học |
| `mascot` | Mèo Miu: hình vẽ, tâm trạng, phụ kiện | Khắp nơi |
| `seasons` | Trang trí theo mùa (Noel, Tết...) | Thanh trên cùng, trang chủ |
| `shop` | Cửa hàng, sàn diễn thời trang cho Miu | `/shop` |
| `profile` | Thông tin người học (`user-stats`, `useUserStore`), trang cài đặt | `/profile`, layout |
| `home` | Bảng điều khiển trang chủ | `/home` |
| `auth` | Đăng nhập, đăng ký, gửi email | `/login`, `/auth/**` |
| `landing` | Trang giới thiệu khi chưa đăng nhập | `/` |
| `shell` | Khung app: sidebar, thanh trên, thanh tab điện thoại, page hero, vuốt để tải lại | `app/(app)/layout.tsx` |
| `admin` | Trang quản trị: bộ từ, video, bài giảng, tình huống, nhập bằng AI, mã kích hoạt, nhật ký | `/admin/**`, `/api/admin/analyze` |

## `shared/`

| Thư mục | Chứa gì |
|---|---|
| `ui/` | Nút, huy hiệu, thanh tiến độ, hộp xác nhận, skeleton, icon |
| `components/` | Component dùng chung: đổi giao diện, bộ lọc cấp độ, nút đọc to, providers |
| `lib/` | `utils` (`cn`), âm thanh (`sfx`), đọc to (`speech`), giao diện (`themes`), gọi tên (`call-name`) |
| `ai/` | Gọi Gemini (`gemini.ts`) và đọc JSON đang được viết dở (`partial-json.ts`) |
| `supabase/` | Kết nối Supabase cho máy chủ, trình duyệt, proxy; kiểu dữ liệu sinh tự động |
| `store/` | `useSoundStore`: bật/tắt âm thanh |

## Một luồng ví dụ: nói một câu với Miu AI

```
features/speak/components/speaking-room.tsx   bấm micro, ghi âm (use-recorder.ts)
        │  POST /api/speak (file ghi âm + lịch sử)
        ▼
app/api/speak/route.ts  →  features/speak/api.ts
        │  1. trừ lượt AI (Supabase: consume_ai_quota)        ┐ chạy
        │  2. Miu trả lời   (shared/ai/gemini.ts, streamJson)  ┘ cùng lúc
        │  3. chấm điểm câu đã chép lời
        │  gửi về từng dòng: say → reply → feedback
        ▼
speaking-room.tsx   hiện câu trả lời và đọc lên ngay, điểm hiện sau
        │  bấm "Kết thúc"
        ▼
features/speak/actions.ts  saveAiSession  →  bảng ai_sessions, speaking_mistakes
features/progress/components/game-shell.tsx  →  cộng XP, xu
```

## Thêm một tính năng mới

1. Tạo `src/features/<tên>/` với `components/`, `lib/`, `actions.ts` khi cần.
2. Tạo route trong `src/app/...` chỉ để lấy dữ liệu và hiển thị component của feature.
3. Cần bảng mới thì thêm file vào `supabase/migrations/`, rồi cập nhật `shared/supabase/database.types.ts`. Bảng mới cần thêm policy restrictive "activated accounts only" (xem `20261218000018_activation_codes.sql`), nếu không tài khoản chưa kích hoạt vẫn đọc được.
4. Chạy `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` trước khi commit.
