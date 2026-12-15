/** The parts of a browser voice that ranking needs. */
export type VoiceInfo = { name: string; lang: string; voiceURI: string };

const FEMALE =
  /\b(ava|emma|jenny|aria|michelle|sonia|libby|natasha|clara|neerja|samantha|allison|susan|zoe|nicky|joelle|karen|moira|tessa|serena|kate|fiona|martha|catherine|zira|hazel|heera|linda|female)\b|google us english/i;
const MALE =
  /\b(andrew|brian|guy|christopher|eric|roger|steffan|ryan|thomas|william|liam|prabhat|connor|mitchell|david|mark|george|ravi|richard|james|sean|alex|fred|aaron|daniel|evan|nathan|tom|arthur|gordon|rishi|oliver|lee|male)\b/i;
// Joke and robot voices that ship with Apple devices.
const NOVELTY =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const NATURAL = /natural|neural|premium|enhanced|google|siri/i;

/** Android writes en_US where other systems write en-US. */
const langOf = (v: VoiceInfo) => v.lang.replace("_", "-").toLowerCase();

export const isNatural = (v: VoiceInfo) => NATURAL.test(v.name);

function score(v: VoiceInfo) {
  const lang = langOf(v);
  let s = 0;
  if (isNatural(v)) s += 40;
  if (FEMALE.test(v.name)) s += 30;
  else if (MALE.test(v.name)) s -= 30;
  if (lang === "en-us") s += 20;
  else if (lang === "en-gb") s += 10;
  // The brightest, friendliest ones where a system offers many.
  if (/\b(ava|emma|jenny|aria|samantha)\b/i.test(v.name)) s += 8;
  return s;
}

/** English voices, brightest and most natural first; joke voices are left out. */
export function rankVoices<T extends VoiceInfo>(voices: T[]): T[] {
  return voices.filter((v) => langOf(v).startsWith("en") && !NOVELTY.test(v.name)).sort((a, b) => score(b) - score(a));
}

/** "Microsoft Ava Online (Natural) - English (United States)" -> "Ava". */
export function voiceLabel(v: VoiceInfo) {
  const name = v.name
    .replace(/\s+-\s+.*$/, "")
    .replace(/\(.*?\)/g, "")
    .replace(/\b(Microsoft|Online|Multilingual|Desktop)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return name || v.name;
}

const ACCENTS: Record<string, string> = {
  "en-us": "Giọng Mỹ",
  "en-gb": "Giọng Anh",
  "en-au": "Giọng Úc",
  "en-ca": "Giọng Canada",
  "en-in": "Giọng Ấn Độ",
  "en-ie": "Giọng Ireland",
};

export function voiceNote(v: VoiceInfo) {
  const gender = FEMALE.test(v.name) ? "nữ" : MALE.test(v.name) ? "nam" : null;
  return [ACCENTS[langOf(v)] ?? "Tiếng Anh", gender, isNatural(v) ? "tự nhiên" : null].filter(Boolean).join(", ");
}
