import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { SeasonLayer } from "@/components/season/season";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { seasonScript } from "@/lib/seasons";
import { installCaptureScript } from "@/lib/pwa";
import { Providers } from "@/components/providers";
import { themeScript } from "@/components/theme-toggle";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "vietnamese"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "MiuLingo — Học tiếng Anh như chơi game", template: "%s · MiuLingo" },
  description:
    "Học từ vựng bằng mini-game, luyện nghe qua video phụ đề song ngữ và luyện nói 1-1 với AI. Cùng mèo Miu mỗi ngày!",
  applicationName: "MiuLingo",
  appleWebApp: { capable: true, title: "MiuLingo", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <InlineScript html={themeScript} />
        <InlineScript html={seasonScript()} />
        <InlineScript html={installCaptureScript} />
        <SeasonLayer />
        <ServiceWorkerRegister />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
