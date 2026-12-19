<div align="center">

<img src="public/icons/icon-192.png" alt="Logo MiuLingo" width="88" />

# MiuLingo

**Học tiếng Anh như chơi game, cùng mèo hồng Miu.**

Mini-game từ vựng, video phụ đề song ngữ, luyện nói 1-1 với AI<br />
và một lộ trình học AI xếp riêng cho từng ngày.

[**Mở app**](https://miulingo.vercel.app) · [Kiến trúc](ARCHITECTURE.md) · [Báo lỗi](https://github.com/Hank62-dev/miulingo/issues)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8e75b2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)

<br />

<img src="docs/images/landing.png" alt="Trang chủ MiuLingo, theme Kẹo bông" width="860" />

</div>

---

## Mục lục

- [Tính năng](#tính-năng)
- [Một ngày học](#một-ngày-học)
- [Công nghệ](#công-nghệ)
- [Kiến trúc](#kiến-trúc)
- [Bắt đầu](#bắt-đầu)
- [Cấu hình](#cấu-hình)
- [Lệnh](#lệnh)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Triển khai](#triển-khai)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Hình ảnh và bản quyền](#hình-ảnh-và-bản-quyền)

## Tính năng

| | |
|---|---|
| 🗺️ **Lộ trình học AI** | Nhập mục tiêu, số phút mỗi ngày, ngày học và độ dài 2, 4 hoặc 8 tuần. Miu phân tích trình độ rồi xếp bài cho từng ngày. Bài lỡ tự dời sang ngày sau, cuối tuần có nhận xét và xếp lại tuần kế tiếp. Cả hành trình hiện thành bàn cờ: học xong một ngày, Miu nhảy thêm một ô tới lâu đài. |
| 🃏 **5 trò chơi từ vựng** | Smart Flashcard ôn theo SM-2, Ghép cặp Siêu tốc, Bắn tỉa Âm thanh, Vua Điền khuyết và Nghe chép chính tả. |
| 🔁 **Ôn tập chung** | Từ đã học, từ lưu trong sổ tay (kèm câu gốc) và câu từng nói sai cùng về một buổi ôn, mỗi thứ theo lịch nhắc riêng. Bận thì có bài *Học 5 phút*: trộn ôn thẻ, nghe xếp câu và nói theo. |
| 📖 **Bài học** | Bài ngữ pháp và mẫu câu ngắn, học xong tự đánh dấu trong lộ trình. |
| 🎬 **Xem & nghe** | Hội thoại và video YouTube có phụ đề Anh–Việt chạy theo từng câu. Lọc theo loại rồi theo cấp độ, bấm vào từ để tra nghĩa, nói đuổi (nghe rồi nói theo, từ nào chưa nghe ra được tô vàng), chép chính tả từng đoạn, tự thêm video kèm phụ đề. |
| 🎙️ **Luyện nói với AI** | Tám chuyện tự do hoặc nhập vai theo tình huống, mỗi thứ là một đoạn chat với Miu: nhắn chữ, gửi tin thoại, hoặc gọi video 1-1 và nói chuyện tự nhiên, không cần bấm nút. AI chấm điểm, sửa lỗi và gợi ý cách nói hay hơn. Lỗi sai gom vào sổ riêng để luyện lại. |
| 🔥 **Động lực mỗi ngày** | XP, xu, chuỗi ngày học, nhiệm vụ ngày, bảng xếp hạng 7 ngày và lịch hoạt động 12 tuần. |
| 🎀 **Miu của riêng bạn** | Dùng xu mua phụ kiện và bộ lông cho Miu. 17 theme (theme nào cũng có màu hồng), sáng/tối, trang trí theo mùa. |
| 🧠 **Miu nhớ bạn** | Miu biết lộ trình, từ hay quên, lỗi từng mắc và chuyện bạn kể khi tám tự do, rồi dùng lại lúc trò chuyện. Người học xem, xóa hoặc tắt được. |
| 🛠️ **Trang quản trị** | Soạn bộ từ, bài học, video và tình huống nói, có AI soạn nháp. Nhập dữ liệu hàng loạt, lấy sẵn từ vựng A1–C2 và bài đọc VOA. Xem từng học viên đang học gì, đã học những gì, và nhật ký thao tác. |
| 📱 **Cài như app** | PWA: thêm vào màn hình chính trên điện thoại, có trang offline. |

<p align="center">
  <img src="docs/images/landing-mobile.png" alt="MiuLingo trên điện thoại, theme Kẹo bông" width="260" />
</p>

## Một ngày học

1. **Mở trang chủ**: thẻ *Hôm nay học gì* liệt kê các bài lộ trình đã xếp cho hôm nay, kèm nhiệm vụ ngày và chuỗi ngày học.
2. **Học**: bấm vào từng bài để chơi một trò từ vựng, đọc bài học, xem video hay nói chuyện với AI. Làm xong, bài tự được đánh dấu.
3. **Nhận thưởng**: mỗi hoạt động cộng XP và xu, giữ chuỗi ngày học và đẩy thứ hạng trong tuần.
4. **Nhìn lại cuối tuần**: Miu tóm tắt điểm mạnh, điểm cần luyện và xếp lại tuần sau cho vừa sức.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| **Web** | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| **Giao diện** | Tailwind CSS v4, Framer Motion, Lucide icons |
| **State** | Zustand, TanStack Query |
| **Dữ liệu** | Supabase: Postgres, Auth, Row Level Security, hàm RPC |
| **AI** | Google Gemini qua `@google/genai`, tự chuyển sang model dự phòng khi model chính lỗi hoặc quá tải |
| **Kiểm tra** | Vitest, ESLint, `tsc --noEmit` |
| **Triển khai** | Vercel (vùng Singapore `sin1`) |

## Kiến trúc

```mermaid
flowchart LR
    subgraph Client["Trình duyệt / PWA"]
        UI["Trang React<br/>(Next.js App Router)"]
    end

    subgraph Next["Next.js trên Vercel"]
        RSC["Server Components<br/>đọc dữ liệu"]
        Actions["Server Actions<br/>ghi dữ liệu"]
        API["Route handlers<br/>/api/speak · /api/dictionary · /api/admin"]
    end

    subgraph Supabase
        Auth["Auth"]
        DB[("Postgres + RLS")]
        RPC["Hàm security definer<br/>record_activity · buy_item · consume_ai_quota"]
    end

    UI --> RSC
    UI --> Actions
    UI --> API
    RSC --> DB
    Actions --> RPC --> DB
    API --> RPC
    API --> Gemini["Google Gemini"]
    Actions --> Gemini
    UI -. đăng nhập .-> Auth
```

Code chia theo tính năng:

- **`src/app`**: chỉ có route của Next.js (page, layout, loading, route handler), giữ mỏng.
- **`src/features/<tên>`**: mỗi tính năng một thư mục gồm `components`, `lib`, `actions.ts`, `api.ts`.
- **`src/shared`**: UI kit, client Supabase, client AI và tiện ích. Không import từ `features`.

Mọi thay đổi XP, xu và chuỗi ngày đi qua hàm Postgres `security definer`, nên client không tự cộng điểm được. Mỗi lượt gọi AI trừ quota ngày qua `consume_ai_quota`. Xem thêm trong [ARCHITECTURE.md](ARCHITECTURE.md).

## Bắt đầu

### Cần có

- [Node.js 22+](https://nodejs.org) và [pnpm](https://pnpm.io) (dự án dùng pnpm, không dùng npm)
- Một project [Supabase](https://supabase.com)
- Khoá [Gemini API](https://aistudio.google.com/apikey) (không bắt buộc: thiếu khoá thì các phần AI tắt, phần còn lại vẫn chạy)

### 1. Cài đặt

```bash
git clone https://github.com/Hank62-dev/miulingo.git
cd miulingo
pnpm install
cp .env.example .env.local   # điền khoá Supabase và Gemini
```

### 2. Tạo cơ sở dữ liệu

Chạy lần lượt các file trong `supabase/migrations/` theo thứ tự tên, rồi nạp dữ liệu mẫu trong `supabase/seed/` (bộ từ, tranh minh hoạ, hội thoại, đồ trong cửa hàng).

### 3. Chạy

```bash
pnpm dev
```

Mở **http://localhost:3000**, đăng ký tài khoản và bắt đầu học.

## Cấu hình

Đặt trong `.env.local` (xem `.env.example`):

| Biến | Mô tả |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase. **Bắt buộc.** |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key. Dùng ở client được vì mọi bảng đã có RLS. **Bắt buộc.** |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ gốc dự phòng cho link đăng nhập khi không đọc được host. |
| `GEMINI_API_KEY` | Khoá Gemini. **Chỉ để ở server**, không bao giờ thêm tiền tố `NEXT_PUBLIC_`. |
| `GEMINI_MODEL` | Model chính, mặc định `gemini-3.5-flash`. |
| `GEMINI_FALLBACK_MODEL` | Model dự phòng, mặc định `gemini-3.5-flash-lite`. |
| `AI_DAILY_LIMIT` | Số lượt gọi AI mỗi người mỗi ngày, mặc định `60`. |

App được làm cho một người học, nên gói miễn phí của Gemini API là đủ dùng hằng ngày.

## Lệnh

| Lệnh | Mô tả |
|---|---|
| `pnpm dev` | Chạy môi trường phát triển ở cổng 3000 |
| `pnpm build` | Build bản production |
| `pnpm start` | Chạy bản đã build |
| `pnpm lint` | Kiểm tra bằng ESLint |
| `pnpm test` | Chạy unit test (Vitest) |
| `pnpm exec tsc --noEmit` | Kiểm tra kiểu TypeScript |
| `node scripts/cutout.mjs in.png out.webp 256` | Tách nền trắng cho ảnh minh hoạ |

## Cơ sở dữ liệu

| Nhóm | Bảng chính |
|---|---|
| Người học | `profiles`, hoạt động, nhiệm vụ ngày, quota AI |
| Từ vựng | bộ từ, từ, tiến độ ôn SM-2, sổ tay (có lịch ôn riêng) |
| Nội dung | bài học, hội thoại, video và phụ đề, tình huống nói |
| Lộ trình | `learning_plans`, `plan_tasks` |
| Cửa hàng | đồ cho Miu, đồ đã mua, đồ đang mặc |

Schema nằm trong `supabase/migrations/`, mọi bảng bật Row Level Security và mỗi người chỉ đọc, sửa được dữ liệu của mình.

**Tài khoản demo (chỉ để thử):** `demo@pinklingo.dev` / `pinklingo123`

## Triển khai

| Phần | Nền tảng | Ghi chú |
|---|---|---|
| Web | **Vercel** | Tự deploy khi push lên `main`. Vùng `sin1` cho gần Supabase. |
| Cơ sở dữ liệu | **Supabase** | Vùng `ap-southeast-1`. Chạy migration trước khi deploy code cần schema mới. |
| AI | **Google Gemini API** | Đặt `GEMINI_API_KEY` trong biến môi trường của Vercel. |

Trước khi push: `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` và `pnpm build` đều phải qua.

## Cấu trúc thư mục

```text
miulingo/
├── src/
│   ├── app/
│   │   ├── (app)/            # Trang sau đăng nhập: home, lo-trinh, learn, watch, speak, shop...
│   │   ├── (auth)/           # Đăng nhập
│   │   ├── admin/            # Trang quản trị
│   │   └── api/              # speak, dictionary, admin
│   ├── features/
│   │   ├── plan/             # Lộ trình học: AI xếp bài, dời bài lỡ, nhìn lại tuần
│   │   ├── review/           # Buổi ôn chung và bài 5 phút
│   │   ├── vocab/            # Bộ từ, SM-2, 5 trò chơi
│   │   ├── lessons/          # Bài học Markdown
│   │   ├── watch/            # Video, phụ đề, tra từ, chép chính tả
│   │   ├── speak/            # Luyện nói AI, sổ lỗi sai
│   │   ├── progress/         # XP, xu, chuỗi ngày, nhiệm vụ
│   │   ├── shop/ mascot/     # Cửa hàng và mèo Miu
│   │   ├── seasons/          # Trang trí theo mùa
│   │   ├── home/ shell/      # Trang chủ, thanh bên, thanh tab
│   │   └── admin/ auth/ landing/ profile/
│   └── shared/               # ui, supabase, ai, lib, store
├── supabase/
│   ├── migrations/           # Schema, RLS, hàm RPC
│   └── seed/                 # Dữ liệu mẫu
├── public/                   # Icon PWA, ảnh mascot, tranh từ vựng, service worker
├── docs/images/              # Ảnh cho README
└── ARCHITECTURE.md           # Quy ước chia code theo tính năng
```

## Hình ảnh và bản quyền

- `public/images/vocab-art/`: tranh minh hoạ phong cách game tạo bằng Canva AI, đã tách nền.
- `public/images/icons/`, `public/images/vocab/`: bộ biểu tượng vẽ riêng cho MiuLingo (SVG). Emoji ngoài bộ này dùng [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, © Microsoft).
- `public/images/mascot/`: ảnh mèo Miu.
- Từ vựng theo trình độ trong trang nhập: [CEFR-J Wordlist 1.5](https://github.com/openlanguageprofiles/olp-en-cefrj) (Yukio Tono, Tokyo University of Foreign Studies) cho A1–B2, Octanove Vocabulary Profile (CC BY-SA 4.0) cho C1–C2. Bài đọc: VOA Learning English.

Dự án cá nhân. © 2026 Hank62-dev.
