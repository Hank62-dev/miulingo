// What Miu calls the learner in cheers: "Tuyệt vời quá, Huy ơi!".

const VN_SURNAMES = new Set(
  "nguyen tran le pham hoang huynh phan vu vo dang bui do ho ngo duong ly truong dinh doan lam mai trinh luong cao quach ta ha tang kieu chau thai la lu van to".split(" "),
);

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/**
 * The name to call someone by. Vietnamese full names put the given name last
 * ("Võ Gia Huy" → "Huy"); others put it first ("Anna Lee" → "Anna").
 * Falls back to "bạn" when there is nothing usable.
 */
export function callName(displayName: string | null | undefined) {
  const words = (displayName ?? "")
    .replace(/@.*$/, "")
    .replace(/[^\p{L}\p{M}\s'-]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "bạn";
  const vietnamese = words.length > 1 && (VN_SURNAMES.has(strip(words[0])) || /[̀-ͯđĐ]/.test(displayName!.normalize("NFD")));
  const name = vietnamese ? words[words.length - 1] : words[0];
  const pretty = name.charAt(0).toLocaleUpperCase("vi") + name.slice(1);
  return pretty.length > 16 ? "bạn" : pretty;
}

/** Fills the {ten} slot in a message with the learner's call name. */
export function personalize(text: string, displayName: string | null | undefined) {
  return text.includes("{ten}") ? text.replaceAll("{ten}", callName(displayName)) : text;
}
