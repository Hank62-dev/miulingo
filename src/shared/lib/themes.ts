/**
 * App themes ("skins"). Every skin keeps pink as its accent; they differ in palette and in surface style:
 * offset (soft-coloured offset shadow), soft (blurred shadow), glow (halo) and glass (translucent). Lines stay light.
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
  | "glass"
  | "frost"
  | "berry"
  | "grid"
  | "picnic"
  | "sunny"
  | "peach"
  | "galaxy"
  | "firefly"
  | "arcade";

export type SkinPref = "auto" | SkinId;

export type Skin = { id: SkinId; name: string; note: string; dark: boolean };

export const SKINS: Skin[] = [
  { id: "miu", name: "Miu", note: "Sáng · Cổ điển", dark: false },
  { id: "night", name: "Miu Đêm", note: "Tối · Cổ điển", dark: true },
  { id: "cotton", name: "Kẹo bông", note: "Pastel mềm mại", dark: false },
  { id: "sakura", name: "Sakura", note: "Xuân · Hoa anh đào", dark: false },
  { id: "matcha", name: "Matcha Latte", note: "Kem và trà xanh", dark: false },
  { id: "paper", name: "Giấy cũ", note: "Máy đọc sách", dark: false },
  { id: "pop", name: "Pop Comic", note: "Truyện tranh rực rỡ", dark: false },
  { id: "grid", name: "Vở ô ly", note: "Giấy kẻ học trò", dark: false },
  { id: "picnic", name: "Picnic", note: "Khăn caro hồng", dark: false },
  { id: "sunny", name: "Ngày nắng", note: "Trời xanh, mây trắng", dark: false },
  { id: "peach", name: "Trà đào", note: "Cam đào mát dịu", dark: false },
  { id: "glass", name: "Liquid Glass", note: "Kính mờ", dark: false },
  { id: "frost", name: "Đông giá", note: "Tối · Xanh băng", dark: true },
  { id: "berry", name: "Berry", note: "Tối · Thu ấm", dark: true },
  { id: "galaxy", name: "Ngân hà", note: "Tối · Trời đầy sao", dark: true },
  { id: "firefly", name: "Đom đóm", note: "Tối · Rừng đêm", dark: true },
  { id: "arcade", name: "Arcade", note: "Tối · Neon", dark: true },
];

export const SKIN_BY_ID = Object.fromEntries(SKINS.map((s) => [s.id, s])) as Record<SkinId, Skin>;
export const isSkinId = (v: unknown): v is SkinId => typeof v === "string" && v in SKIN_BY_ID;

/** Runs before paint: applies the saved skin (or light/dark from the system) so nothing flashes. */
export const themeScript = `(function(){try{var h=document.documentElement,s=localStorage.getItem('pl-skin'),d=${JSON.stringify(
  SKINS.filter((s) => s.dark).map((s) => s.id),
)},k=${JSON.stringify(SKINS.map((s) => s.id))};if(s&&k.indexOf(s)>-1){h.dataset.skin=s;if(d.indexOf(s)>-1)h.classList.add('dark')}else{var t=localStorage.getItem('pl-theme');if(t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)h.classList.add('dark')}if(localStorage.getItem('pl-sidebar')==='collapsed')h.dataset.sidebar='collapsed'}catch(e){}})()`;
