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

export const SCENARIOS: Scenario[] = [
  {
    id: "cafe",
    title: "Gọi đồ ở quán cà phê",
    emoji: "☕",
    level: "Beginner",
    role: "a friendly barista at a cozy coffee shop in London",
    setting: "The learner is a customer ordering at the counter.",
    mission: ["Gọi một đồ uống và chọn cỡ", "Hỏi giá", "Chọn uống tại chỗ hay mang đi"],
    opening: { en: "Hi there! Welcome to Bean & Bloom. What can I get for you today?", vi: "Chào bạn! Chào mừng đến Bean & Bloom. Hôm nay bạn muốn dùng gì?" },
  },
  {
    id: "new-friend",
    title: "Làm quen bạn mới",
    emoji: "👋",
    level: "Beginner",
    role: "Emma, a cheerful exchange student from Canada meeting the learner at a campus event",
    setting: "Two students meet for the first time at a welcome party.",
    mission: ["Giới thiệu tên và quê quán", "Hỏi về sở thích của Emma", "Rủ Emma đi chơi cuối tuần"],
    opening: { en: "Hey! I'm Emma, I just arrived from Toronto. Is this your first welcome party too?", vi: "Chào! Mình là Emma, mình vừa đến từ Toronto. Đây cũng là buổi tiệc chào mừng đầu tiên của bạn à?" },
  },
  {
    id: "hotel",
    title: "Nhận phòng khách sạn",
    emoji: "🏨",
    level: "Intermediate",
    role: "a polite receptionist at a hotel in Singapore",
    setting: "The learner arrives to check in; their booking has a small problem (the room type is different).",
    mission: ["Đưa thông tin đặt phòng", "Xử lý chuyện sai loại phòng", "Hỏi giờ ăn sáng và Wi-Fi"],
    opening: { en: "Good evening and welcome to the Marina Bay Hotel. Do you have a reservation with us?", vi: "Chào buổi tối, chào mừng quý khách đến khách sạn Marina Bay. Quý khách đã đặt phòng chưa ạ?" },
  },
  {
    id: "doctor",
    title: "Đi khám bác sĩ",
    emoji: "🩺",
    level: "Intermediate",
    role: "Dr. Patel, a caring general practitioner",
    setting: "The learner visits the clinic because they have been feeling unwell for a few days.",
    mission: ["Mô tả triệu chứng", "Nói đã bị bao lâu", "Hỏi cách uống thuốc"],
    opening: { en: "Hello, please have a seat. So, what seems to be the problem today?", vi: "Chào bạn, mời ngồi. Hôm nay bạn thấy không khỏe ở đâu?" },
  },
  {
    id: "interview",
    title: "Phỏng vấn xin việc",
    emoji: "💼",
    level: "Advanced",
    role: "Sarah, a hiring manager at a tech startup interviewing for a junior position",
    setting: "A job interview. Ask realistic follow-up questions about experience, strengths and teamwork.",
    mission: ["Giới thiệu bản thân", "Kể một thành tích", "Đặt một câu hỏi cho nhà tuyển dụng"],
    opening: { en: "Thanks for coming in today. To start, could you tell me a little about yourself?", vi: "Cảm ơn bạn đã đến hôm nay. Để bắt đầu, bạn có thể giới thiệu đôi chút về bản thân không?" },
  },
  {
    id: "debate",
    title: "Tranh luận nhẹ nhàng",
    emoji: "🗣️",
    level: "Advanced",
    role: "Leo, a curious friend who enjoys friendly debates and takes the opposite side",
    setting: "Friends chat about whether students should use AI tools for homework.",
    mission: ["Nêu quan điểm rõ ràng", "Đưa ra ví dụ", "Phản biện ý kiến của Leo một cách lịch sự"],
    opening: { en: "Honestly, I think students shouldn't use AI for homework at all. It's basically cheating. What do you think?", vi: "Thật lòng mình nghĩ học sinh không nên dùng AI làm bài tập. Về cơ bản là gian lận. Bạn nghĩ sao?" },
  },
];

export function getScenario(id: string) {
  return SCENARIOS.find((s) => s.id === id) ?? null;
}

export type ChatTurn = { role: "ai" | "user"; en: string; vi?: string; feedback?: TurnFeedback };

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
