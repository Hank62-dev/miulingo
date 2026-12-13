export type Scenario = {
  id: string;
  title: string;
  emoji: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  /** Who the AI plays. */
  role: string;
  /** What the learner should try to do, shown as a mission. */
  mission: string[];
  /** The AI's first line, so the session starts instantly without an API call. */
  opening: { en: string; vi: string };
  setting: string;
};

// Scenarios live in the `scenarios` table and are managed from /admin (see lib/scenarios-db.ts).

export type ChatTurn = {
  role: "ai" | "user";
  en: string;
  vi?: string;
  feedback?: TurnFeedback;
  /** The coach's marks for this line are still on the way. */
  checking?: boolean;
};

export type TurnFeedback = {
  score: number;
  corrections: { wrong: string; right: string; explain_vi: string }[];
  better: string;
  tip_vi: string;
};

export type SpeakReply = {
  transcript: string;
  reply: string;
  reply_vi: string;
  feedback: TurnFeedback;
  mission_done: number[];
  finished: boolean;
};

export type Hint = { en: string; vi: string };

export const MAX_TURNS = 12;
