/**
 * Seasonal themes: the app dresses up automatically around holidays (Vietnam time).
 * Lunar holidays (Tết, Trung Thu) use a precomputed Gregorian date table.
 */
export type SeasonId = "newyear" | "tet" | "valentine" | "women" | "midautumn" | "halloween" | "teacher" | "christmas";
export type SeasonPref = "auto" | "off" | SeasonId;

export type Season = {
  id: SeasonId;
  name: string;
  greetingEn: string;
  greetingVi: string;
  /** Accessory Miu wears when the learner has none equipped. */
  accessory: string;
  particle: "snow" | "petal" | "heart" | "lantern" | "leaf" | "star" | "confetti" | "flower";
  words: { en: string; vi: string }[];
};

export const SEASONS: Record<SeasonId, Season> = {
  newyear: {
    id: "newyear",
    name: "Năm mới",
    greetingEn: "Happy New Year!",
    greetingVi: "Chúc mừng năm mới!",
    accessory: "crown",
    particle: "confetti",
    words: [
      { en: "fireworks", vi: "pháo hoa" },
      { en: "countdown", vi: "đếm ngược" },
      { en: "resolution", vi: "quyết tâm năm mới" },
      { en: "celebrate", vi: "ăn mừng" },
    ],
  },
  tet: {
    id: "tet",
    name: "Tết Nguyên Đán",
    greetingEn: "Happy Lunar New Year!",
    greetingVi: "Chúc mừng năm mới, an khang thịnh vượng!",
    accessory: "mai",
    particle: "petal",
    words: [
      { en: "lucky money", vi: "tiền lì xì" },
      { en: "apricot blossom", vi: "hoa mai" },
      { en: "family reunion", vi: "sum họp gia đình" },
      { en: "sticky rice cake", vi: "bánh chưng" },
    ],
  },
  valentine: {
    id: "valentine",
    name: "Valentine",
    greetingEn: "Happy Valentine's Day!",
    greetingVi: "Chúc mừng ngày Lễ Tình nhân!",
    accessory: "hearts",
    particle: "heart",
    words: [
      { en: "sweetheart", vi: "người yêu dấu" },
      { en: "bouquet", vi: "bó hoa" },
      { en: "crush", vi: "người mình thầm thích" },
      { en: "chocolate", vi: "sô-cô-la" },
    ],
  },
  women: {
    id: "women",
    name: "Quốc tế Phụ nữ 8/3",
    greetingEn: "Happy Women's Day!",
    greetingVi: "Chúc mừng ngày Quốc tế Phụ nữ!",
    accessory: "wreath",
    particle: "flower",
    words: [
      { en: "appreciate", vi: "trân trọng" },
      { en: "gorgeous", vi: "lộng lẫy" },
      { en: "empower", vi: "trao quyền, tiếp sức" },
      { en: "gratitude", vi: "lòng biết ơn" },
    ],
  },
  midautumn: {
    id: "midautumn",
    name: "Tết Trung Thu",
    greetingEn: "Happy Mid-Autumn Festival!",
    greetingVi: "Trung Thu vui vẻ!",
    accessory: "bow",
    particle: "lantern",
    words: [
      { en: "lantern", vi: "đèn lồng" },
      { en: "mooncake", vi: "bánh trung thu" },
      { en: "full moon", vi: "trăng rằm" },
      { en: "lion dance", vi: "múa lân" },
    ],
  },
  halloween: {
    id: "halloween",
    name: "Halloween",
    greetingEn: "Happy Halloween!",
    greetingVi: "Halloween vui vẻ, đừng sợ nha!",
    accessory: "witch",
    particle: "leaf",
    words: [
      { en: "pumpkin", vi: "bí ngô" },
      { en: "costume", vi: "trang phục hoá trang" },
      { en: "spooky", vi: "rùng rợn" },
      { en: "trick or treat", vi: "cho kẹo hay bị ghẹo" },
    ],
  },
  teacher: {
    id: "teacher",
    name: "Nhà giáo Việt Nam 20/11",
    greetingEn: "Happy Teachers' Day!",
    greetingVi: "Tri ân thầy cô ngày 20/11!",
    accessory: "glasses",
    particle: "star",
    words: [
      { en: "mentor", vi: "người dẫn dắt" },
      { en: "grateful", vi: "biết ơn" },
      { en: "inspire", vi: "truyền cảm hứng" },
      { en: "lesson", vi: "bài học" },
    ],
  },
  christmas: {
    id: "christmas",
    name: "Giáng sinh",
    greetingEn: "Merry Christmas!",
    greetingVi: "Giáng sinh an lành!",
    accessory: "santa",
    particle: "snow",
    words: [
      { en: "reindeer", vi: "tuần lộc" },
      { en: "snowflake", vi: "bông tuyết" },
      { en: "ornament", vi: "đồ trang trí" },
      { en: "stocking", vi: "chiếc tất treo quà" },
    ],
  },
};

const LUNAR_NEW_YEAR: Record<number, string> = {
  2025: "01-29",
  2026: "02-17",
  2027: "02-06",
  2028: "01-26",
  2029: "02-13",
  2030: "02-03",
  2031: "01-23",
  2032: "02-11",
};
const MID_AUTUMN: Record<number, string> = {
  2025: "10-06",
  2026: "09-25",
  2027: "09-15",
  2028: "10-03",
  2029: "09-22",
  2030: "09-12",
  2031: "10-01",
  2032: "09-19",
};

function shift(ymd: string, days: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Inclusive [start, end, id] ranges (YYYY-MM-DD) for one year, most specific first. */
export function seasonRanges(year: number): [string, string, SeasonId][] {
  const y = String(year);
  const out: [string, string, SeasonId][] = [];
  if (LUNAR_NEW_YEAR[year]) {
    const day = `${y}-${LUNAR_NEW_YEAR[year]}`;
    out.push([shift(day, -10), shift(day, 7), "tet"]);
  }
  if (MID_AUTUMN[year]) {
    const day = `${y}-${MID_AUTUMN[year]}`;
    out.push([shift(day, -6), shift(day, 2), "midautumn"]);
  }
  out.push(
    [`${y}-01-01`, `${y}-01-02`, "newyear"],
    [`${y}-02-12`, `${y}-02-15`, "valentine"],
    [`${y}-03-06`, `${y}-03-09`, "women"],
    [`${y}-10-25`, `${y}-11-01`, "halloween"],
    [`${y}-11-17`, `${y}-11-21`, "teacher"],
    [`${y}-12-01`, `${y}-12-26`, "christmas"],
    [`${y}-12-30`, `${y}-12-31`, "newyear"],
  );
  return out;
}

/** Season active on a YYYY-MM-DD date, or null. */
export function seasonForDate(ymd: string): SeasonId | null {
  const year = Number(ymd.slice(0, 4));
  for (const [start, end, id] of seasonRanges(year)) if (ymd >= start && ymd <= end) return id;
  return null;
}

/** Today's date in Vietnam as YYYY-MM-DD. */
export function todayVN(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
}

export function resolveSeason(pref: SeasonPref, ymd = todayVN()): SeasonId | null {
  if (pref === "off") return null;
  if (pref === "auto") return seasonForDate(ymd);
  return pref in SEASONS ? pref : null;
}

/**
 * Inline script (runs before paint): sets <html data-season> from the saved preference,
 * using the same date table as seasonForDate.
 */
export function seasonScript() {
  const now = new Date();
  const year = Number(todayVN(now).slice(0, 4));
  const ranges = [...seasonRanges(year - 1), ...seasonRanges(year), ...seasonRanges(year + 1)];
  return `(function(){try{var p=localStorage.getItem('pl-season')||'auto';var s=null;if(p==='auto'){var d=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());var r=${JSON.stringify(ranges)};for(var i=0;i<r.length;i++){if(d>=r[i][0]&&d<=r[i][1]){s=r[i][2];break}}}else if(p!=='off'){s=p}if(s)document.documentElement.dataset.season=s}catch(e){}})()`;
}
