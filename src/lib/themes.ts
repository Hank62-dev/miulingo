/**
 * App themes ("skins"). Every skin keeps pink as its accent; they differ in palette and in surface style:
 * brutal (hard offset shadow), soft (blurred shadow, quiet lines), glow (neon halo) and glass (translucent).
 * Tokens live in globals.css under [data-skin="id"], so a preview tile can wear a skin locally.
 */
export type SkinId =
  | "miu"
  | "cotton"
  | "sakura"
  | "matcha"
  | "paper"
  | "pop"
  | "night"
  | "neon"
  | "glass"
  | "frost"
  | "berry"
  | "rebel";

export type SkinPref = "auto" | SkinId;

export type Skin = { id: SkinId; name: string; note: string; dark: boolean };

export const SKINS: Skin[] = [
  { id: "miu", name: "Miu", note: "Sáng · Viền đậm", dark: false },
  { id: "night", name: "Miu Đêm", note: "Tối · Viền đậm", dark: true },
  { id: "cotton", name: "Kẹo bông", note: "Pastel mềm mại", dark: false },
  { id: "sakura", name: "Sakura", note: "Xuân · Hoa anh đào", dark: false },
  { id: "matcha", name: "Matcha Latte", note: "Kem và trà xanh", dark: false },
  { id: "paper", name: "Giấy cũ", note: "Máy đọc sách", dark: false },
  { id: "pop", name: "Pop Comic", note: "Truyện tranh rực rỡ", dark: false },
  { id: "neon", name: "Neon 80s", note: "Tối · Phát sáng", dark: true },
  { id: "glass", name: "Kính lỏng", note: "Tối · Trong suốt", dark: true },
  { id: "frost", name: "Đông giá", note: "Tối · Xanh băng", dark: true },
  { id: "berry", name: "Berry", note: "Tối · Thu ấm", dark: true },
  { id: "rebel", name: "Phá cách", note: "Đen đỏ · Góc chéo", dark: true },
];

export const SKIN_BY_ID = Object.fromEntries(SKINS.map((s) => [s.id, s])) as Record<SkinId, Skin>;
export const isSkinId = (v: unknown): v is SkinId => typeof v === "string" && v in SKIN_BY_ID;

/** Runs before paint: applies the saved skin (or light/dark from the system) so nothing flashes. */
export const themeScript = `(function(){try{var h=document.documentElement,s=localStorage.getItem('pl-skin'),d=${JSON.stringify(
  SKINS.filter((s) => s.dark).map((s) => s.id),
)},k=${JSON.stringify(SKINS.map((s) => s.id))};if(s&&k.indexOf(s)>-1){h.dataset.skin=s;if(d.indexOf(s)>-1)h.classList.add('dark')}else{var t=localStorage.getItem('pl-theme');if(t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)h.classList.add('dark')}if(localStorage.getItem('pl-sidebar')==='collapsed')h.dataset.sidebar='collapsed'}catch(e){}})()`;
