/** The emoji MiuLingo has its own drawing for, in public/images/icons. */
export const DRAWN = new Set(
  "📚 📖 ✏️ 📝 🎓 🏫 🧠 💡 🔤 🗣️ 👂 🎧 📓 🎯 📐 🔬 🌐 🇬🇧 🇺🇸 💬 👋 🤝 😊 😂 🥰 😢 😡 😴 🤔 😮 ❤️ 💌 🎉 🎂 📞 ✉️ 👨‍👩‍👧 👫 ☕ 🍵 🧋 🍔 🍕 🍜 🍚 🍣 🥗 🍰 🍎 🍌 🥖 🍳 🍽️ 🛒 🧑‍🍳 🍷 🥤 ✈️ 🧳 🏨 🗺️ 🧭 🚆 🚕 🚌 🚲 🛵 🚢 🗽 🗼 📸 🎫 🛂 💼 👔 💻 📊 📈 💰 💳 🏦 📅 🗓️ ⏰ ⏳ 📧 🧾 🏢 👩‍💻 👨‍⚕️ 👩‍🏫 👮 🔧 📦 🤖 🛋️ 🛏️ 🚿 🧺 🧹 👗 👟 🛍️ 📱 📺 🎬 🎵 🎮 🐶 🐱 🌱 🎨 📰 🏥 💊 🩺 🤒 🦷 🧘 🏃 🏋️ ⚽ 🏀 🏸 🏊 🚴 🥇 💪 🥦 ☀️ 🌦️ 🌧️ ⛈️ ❄️ 🌈 🌸 🍂 🌊 🌍 🔥 🐘 🦁 🐼 🦋 🐟 🐦 ♻️ ✨ ⚡ 🔑 🔒 ❓ ❗ ✅ ❌ 🔁 🧩 🎲 📌 🏷️ 🔍 🌟 🎀 🐾 🍀 🎒 💈 🔗 ✂️ 👕 🍝 👑 🐥 🎈 🏆 🎁 🍦 🏖️ ⛰️ 🏕️ 🏠 🌳 🌙 ⭐ 🚀 💎 🐧 🏰".split(" ").map(bare),
);

/** Without the invisible "show as a picture" mark, so both ways of typing an emoji match. */
function bare(emoji: string) {
  return emoji.replaceAll("\uFE0F", "");
}

const code = (emoji: string) => [...emoji].map((c) => c.codePointAt(0)!.toString(16)).join("-");

/** Our drawing of an emoji, or the Fluent 3D one (Microsoft, MIT licence, from jsDelivr) when we have none. */
export const emojiUrl = (emoji: string) =>
  DRAWN.has(bare(emoji)) ? `/images/icons/${code(bare(emoji))}.svg` : `https://cdn.jsdelivr.net/npm/@lobehub/fluent-emoji-3d@1.1.0/assets/${code(emoji)}.webp`;
