/** File name of an emoji in the Fluent 3D set: its code points in hex, joined with "-". */
export function emojiCode(emoji: string) {
  return [...emoji].map((c) => c.codePointAt(0)!.toString(16)).join("-");
}

/** Fluent Emoji 3D by Microsoft (MIT licence), served by jsDelivr from the @lobehub/fluent-emoji-3d package. */
export const emojiUrl = (emoji: string) => `https://cdn.jsdelivr.net/npm/@lobehub/fluent-emoji-3d@1.1.0/assets/${emojiCode(emoji)}.webp`;
