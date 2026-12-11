import type { MetadataRoute } from "next";

/** Lets learners install MiuLingo on their phone's home screen and open it full-screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MiuLingo — Học tiếng Anh như chơi game",
    short_name: "MiuLingo",
    description: "Mini-game từ vựng, video phụ đề song ngữ và luyện nói 1-1 với AI cùng mèo Miu.",
    lang: "vi",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff5f9",
    theme_color: "#ff5c9a",
    categories: ["education", "games"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Ôn tập từ vựng", url: "/learn/review", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Luyện nói AI", url: "/speak", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Xem & Nghe", url: "/watch", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
