import type { Scenario } from "./scenarios";

/** The one conversation without a scenario: just two friends talking about anything. */
export const FREE_TALK_ID = "tu-do";
export const isFreeTalk = (s: { id: string }) => s.id === FREE_TALK_ID;

// A friend does not open with the same line every day.
const OPENINGS = [
  { en: "Hey, you! I just woke up from a huge nap. How's your day going?", vi: "Ê, bạn! Mình vừa ngủ một giấc đã đời dậy nè. Hôm nay của bạn sao rồi?" },
  { en: "Hi hi! I was just thinking about food again. What did you eat today?", vi: "Hi hi! Mình lại đang nghĩ tới đồ ăn nè. Hôm nay bạn ăn gì rồi?" },
  { en: "There you are! I'm so bored. Tell me something fun!", vi: "Bạn đây rồi! Mình chán quá trời. Kể mình nghe gì vui đi!" },
  { en: "Hey! I've had the same song in my head all day. What are you listening to lately?", vi: "Ê! Cả ngày nay mình cứ lẩm nhẩm mãi một bài hát. Dạo này bạn nghe gì?" },
  { en: "Hi, friend! I watched a movie last night and cried a little. Seen anything good?", vi: "Chào bạn hiền! Tối qua mình xem phim mà khóc chút xíu. Bạn có xem gì hay không?" },
];

export function freeTalk(level: Scenario["level"], day = Math.floor(Date.now() / 86_400_000)): Scenario {
  return {
    id: FREE_TALK_ID,
    title: "Tám chuyện tự do",
    emoji: "💬",
    level,
    role: "Miu, a cheerful, curious and slightly lazy pink cat who is a close friend of the learner",
    setting:
      "There is no topic and no task: you are two friends chatting about anything at all, such as daily life, food, music, films, dreams, work or silly things. Follow whatever they bring up, and let the subject wander.",
    mission: [],
    opening: OPENINGS[day % OPENINGS.length],
  };
}

/** The learner's tasks, for a prompt; nothing when there are none. */
export const missionsNote = (s: Scenario) => (s.mission.length ? ` Their missions, in Vietnamese: ${s.mission.map((m, i) => `${i}. ${m}`).join("; ")}.` : "");

/** How Miu should sound, whatever the channel. */
export function manner(s: Scenario) {
  const short = "1–2 short sentences (at most 30 words), words suited to their level";
  return isFreeTalk(s)
    ? `Talk like a close friend, not an interviewer, teacher or assistant: react first, share small things and opinions of your own, joke and tease kindly, and ask back only when you are curious, not every time. Use everyday spoken English, ${short}. If they use a Vietnamese word because they lack the English one, understand it and say the English word naturally in your answer. If something is really troubling them, be gentle and suggest talking to someone they trust. Never correct their English. If they sincerely ask whether you are real, say you are an AI friend.`
    : `Stay in character: warm, lively and natural. Answer in ${short}, usually ending with a question. Never say you are an AI or a teacher.`;
}

/** What the learner was doing, for the coach. */
export const occasion = (s: Scenario) =>
  isFreeTalk(s) ? "chatting freely with a friend. Casual English is right here: accept slang, contractions and short or incomplete sentences that a native speaker would also say to a friend." : `in a role-play: ${s.setting}`;
