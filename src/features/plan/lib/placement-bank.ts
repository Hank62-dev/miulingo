import type { Question } from "./placement";

/**
 * The placement test's questions: four per level for each part, written for Vietnamese learners.
 * The right answer is always the first option; the screen shuffles them.
 */
export const PLACEMENT_BANK: readonly Question[] = [
  /* ───────── Vocabulary: what the word in bold means ───────── */
  { id: "v-a1-1", skill: "vocab", level: "A1", word: "brother", prompt: "My brother is ten years old.", options: ["anh/em trai", "bố", "bạn thân", "chú"] },
  { id: "v-a1-2", skill: "vocab", level: "A1", word: "closed", prompt: "The shop is closed on Sunday.", options: ["đóng cửa", "mở cửa", "đông khách", "giảm giá"] },
  { id: "v-a1-3", skill: "vocab", level: "A1", word: "cold", prompt: "It is very cold today.", options: ["lạnh", "nóng", "ẩm", "đẹp trời"] },
  { id: "v-a1-4", skill: "vocab", level: "A1", word: "wake up", prompt: "I wake up at six o'clock.", options: ["thức dậy", "đi ngủ", "ăn sáng", "tập thể dục"] },

  { id: "v-a2-1", skill: "vocab", level: "A2", word: "book", prompt: "We need to book a table for four.", options: ["đặt trước", "đọc", "dọn dẹp", "trả tiền"] },
  { id: "v-a2-2", skill: "vocab", level: "A2", word: "late", prompt: "The train was late again.", options: ["trễ, muộn", "đông người", "sạch sẽ", "rẻ"] },
  { id: "v-a2-3", skill: "vocab", level: "A2", word: "borrowed", prompt: "She borrowed my umbrella.", options: ["mượn", "làm mất", "mua", "sửa"] },
  { id: "v-a2-4", skill: "vocab", level: "A2", word: "left", prompt: "Turn left at the bank.", options: ["bên trái", "bên phải", "đi thẳng", "quay lại"] },

  { id: "v-b1-1", skill: "vocab", level: "B1", word: "exhausted", prompt: "I'm exhausted after the long trip.", options: ["kiệt sức", "hào hứng", "bối rối", "thất vọng"] },
  { id: "v-b1-2", skill: "vocab", level: "B1", word: "postpone", prompt: "The company decided to postpone the meeting.", options: ["hoãn lại", "hủy bỏ", "tổ chức", "rút ngắn"] },
  { id: "v-b1-3", skill: "vocab", level: "B1", word: "admitted", prompt: "He admitted that he was wrong.", options: ["thừa nhận", "phủ nhận", "giả vờ", "quên mất"] },
  { id: "v-b1-4", skill: "vocab", level: "B1", word: "increased", prompt: "Prices have increased a lot this year.", options: ["tăng", "giảm", "giữ nguyên", "dao động"] },

  { id: "v-b2-1", skill: "vocab", level: "B2", word: "vague", prompt: "Her explanation was vague, so nobody understood the plan.", options: ["mơ hồ", "chi tiết", "thuyết phục", "ngắn gọn"] },
  { id: "v-b2-2", skill: "vocab", level: "B2", word: "tackle", prompt: "We need to tackle this problem before it gets worse.", options: ["giải quyết, xử lý", "che giấu", "né tránh", "báo cáo"] },
  { id: "v-b2-3", skill: "vocab", level: "B2", word: "significant", prompt: "The new policy had a significant impact on sales.", options: ["đáng kể", "nhỏ nhặt", "tiêu cực", "bất ngờ"] },
  { id: "v-b2-4", skill: "vocab", level: "B2", word: "reluctant", prompt: "He is reluctant to change his habits.", options: ["miễn cưỡng, ngần ngại", "háo hức", "quyết tâm", "có khả năng"] },

  { id: "v-c1-1", skill: "vocab", level: "C1", word: "undermines", prompt: "The new evidence undermines his argument.", options: ["làm suy yếu", "củng cố", "minh họa", "thay thế"] },
  { id: "v-c1-2", skill: "vocab", level: "C1", word: "meticulous", prompt: "She gave a meticulous account of the events.", options: ["tỉ mỉ, kỹ lưỡng", "sơ sài", "thiên vị", "cảm động"] },
  { id: "v-c1-3", skill: "vocab", level: "C1", word: "at odds", prompt: "The two reports are at odds with each other.", options: ["mâu thuẫn", "giống hệt", "bổ sung", "liên quan"] },
  { id: "v-c1-4", skill: "vocab", level: "C1", word: "candid", prompt: "His candid remarks surprised the interviewer.", options: ["thẳng thắn", "khiếm nhã", "dí dỏm", "rụt rè"] },

  /* ───────── Grammar: fill the gap ───────── */
  { id: "g-a1-1", skill: "grammar", level: "A1", prompt: "She ___ a teacher.", options: ["is", "are", "am", "be"] },
  { id: "g-a1-2", skill: "grammar", level: "A1", prompt: "I ___ coffee every morning.", options: ["drink", "drinks", "drinking", "am drink"] },
  { id: "g-a1-3", skill: "grammar", level: "A1", prompt: "There ___ two cats in the garden.", options: ["are", "is", "be", "has"] },
  { id: "g-a1-4", skill: "grammar", level: "A1", prompt: "___ you like pizza?", options: ["Do", "Does", "Are", "Is"] },

  { id: "g-a2-1", skill: "grammar", level: "A2", prompt: "Yesterday we ___ to the beach.", options: ["went", "go", "gone", "going"] },
  { id: "g-a2-2", skill: "grammar", level: "A2", prompt: "She is ___ than her sister.", options: ["taller", "more tall", "tallest", "the tallest"] },
  { id: "g-a2-3", skill: "grammar", level: "A2", prompt: "I ___ TV when the phone rang.", options: ["was watching", "watched", "am watching", "watch"] },
  { id: "g-a2-4", skill: "grammar", level: "A2", prompt: "We have lived here ___ 2019.", options: ["since", "for", "from", "at"] },

  { id: "g-b1-1", skill: "grammar", level: "B1", prompt: "If it rains tomorrow, we ___ at home.", options: ["will stay", "stayed", "would stay", "stay will"] },
  { id: "g-b1-2", skill: "grammar", level: "B1", prompt: "I have never ___ sushi before.", options: ["eaten", "ate", "eat", "eating"] },
  { id: "g-b1-3", skill: "grammar", level: "B1", prompt: "This bridge ___ in 1990.", options: ["was built", "built", "is building", "has build"] },
  { id: "g-b1-4", skill: "grammar", level: "B1", prompt: "He asked me where I ___.", options: ["lived", "do live", "did I live", "living"] },

  { id: "g-b2-1", skill: "grammar", level: "B2", prompt: "If I ___ more time, I would learn Japanese.", options: ["had", "have", "will have", "would have"] },
  { id: "g-b2-2", skill: "grammar", level: "B2", prompt: "By the time we arrived, the film ___.", options: ["had already started", "already starts", "has already started", "was already start"] },
  { id: "g-b2-3", skill: "grammar", level: "B2", prompt: "She suggested ___ a taxi.", options: ["taking", "to take", "take", "to taking"] },
  { id: "g-b2-4", skill: "grammar", level: "B2", prompt: "I'm not used to ___ up so early.", options: ["getting", "get", "got", "have got"] },

  { id: "g-c1-1", skill: "grammar", level: "C1", prompt: "___ had I sat down than the phone rang.", options: ["No sooner", "Hardly", "As soon as", "Barely"] },
  { id: "g-c1-2", skill: "grammar", level: "C1", prompt: "If she had taken the job, she ___ in Paris now.", options: ["would be living", "would have lived", "will live", "had lived"] },
  { id: "g-c1-3", skill: "grammar", level: "C1", prompt: "It's high time we ___ a decision.", options: ["made", "make", "will make", "have made"] },
  { id: "g-c1-4", skill: "grammar", level: "C1", prompt: "The report, ___ findings were published yesterday, caused a stir.", options: ["whose", "which", "that", "its"] },

  /* ───────── Listening: hear a sentence, answer in Vietnamese ───────── */
  { id: "l-a1-1", skill: "listening", level: "A1", audio: "Hello, my name is Anna and I am from Canada.", prompt: "Anna đến từ đâu?", options: ["Canada", "Mỹ", "Úc", "Anh"] },
  { id: "l-a1-2", skill: "listening", level: "A1", audio: "The bus leaves at seven fifteen.", prompt: "Xe buýt chạy lúc mấy giờ?", options: ["7:15", "7:50", "6:15", "7:00"] },
  { id: "l-a1-3", skill: "listening", level: "A1", audio: "I have two sisters and one brother.", prompt: "Người nói có những anh chị em nào?", options: ["2 chị em gái và 1 anh em trai", "1 chị em gái và 2 anh em trai", "3 chị em gái", "2 anh em trai"] },
  { id: "l-a1-4", skill: "listening", level: "A1", audio: "Can I have a cup of tea with milk, please?", prompt: "Người nói muốn gọi gì?", options: ["Trà sữa", "Cà phê sữa", "Nước cam", "Trà chanh"] },

  { id: "l-a2-1", skill: "listening", level: "A2", audio: "Sorry, I can't come to the party on Saturday because I have to work.", prompt: "Vì sao người nói không đến bữa tiệc?", options: ["Phải đi làm", "Bị ốm", "Đi du lịch", "Không được mời"] },
  { id: "l-a2-2", skill: "listening", level: "A2", audio: "The museum is next to the post office, opposite the park.", prompt: "Bảo tàng ở đâu?", options: ["Cạnh bưu điện, đối diện công viên", "Cạnh công viên, đối diện bưu điện", "Phía sau bưu điện", "Bên trong công viên"] },
  { id: "l-a2-3", skill: "listening", level: "A2", audio: "It was sunny in the morning, but it started raining in the afternoon.", prompt: "Buổi chiều thời tiết thế nào?", options: ["Mưa", "Nắng", "Có tuyết", "Nhiều gió"] },
  { id: "l-a2-4", skill: "listening", level: "A2", audio: "These shoes are forty dollars, but they're twenty percent off today.", prompt: "Hôm nay đôi giày được giảm bao nhiêu?", options: ["20%", "40%", "14%", "12%"] },

  { id: "l-b1-1", skill: "listening", level: "B1", audio: "I used to play the piano when I was a kid, but I gave it up when I started high school.", prompt: "Câu nào đúng?", options: ["Người nói bỏ chơi piano khi lên cấp ba", "Người nói vẫn chơi piano mỗi ngày", "Người nói bắt đầu học piano ở cấp ba", "Người nói chưa từng chơi nhạc cụ"] },
  { id: "l-b1-2", skill: "listening", level: "B1", audio: "We were going to fly to Da Nang, but the flight was cancelled, so we took the train instead.", prompt: "Cuối cùng họ đi Đà Nẵng bằng gì?", options: ["Tàu hỏa", "Máy bay", "Xe khách", "Họ không đi nữa"] },
  { id: "l-b1-3", skill: "listening", level: "B1", audio: "Could you send me the report by Friday? I need to check it before the meeting on Monday.", prompt: "Người nói cần bản báo cáo khi nào?", options: ["Chậm nhất là thứ Sáu", "Thứ Hai", "Sau cuộc họp", "Ngay hôm nay"] },
  { id: "l-b1-4", skill: "listening", level: "B1", audio: "I'd rather stay in tonight. I'm tired and there's a film I want to watch.", prompt: "Tối nay người nói muốn làm gì?", options: ["Ở nhà xem phim", "Ra rạp xem phim", "Đi ngủ sớm", "Đi ăn ngoài"] },

  { id: "l-b2-1", skill: "listening", level: "B2", audio: "Despite the bad reviews, the restaurant was packed, and to be honest the food was better than I expected.", prompt: "Người nói thấy đồ ăn thế nào?", options: ["Ngon hơn mong đợi", "Tệ như lời nhận xét", "Bình thường", "Quá đắt"] },
  { id: "l-b2-2", skill: "listening", level: "B2", audio: "If the client hadn't changed the deadline, we would have finished the project last week.", prompt: "Vì sao dự án chưa xong vào tuần trước?", options: ["Khách hàng đổi hạn chót", "Nhóm thiếu người", "Khách hàng hủy dự án", "Nhóm làm sai yêu cầu"] },
  { id: "l-b2-3", skill: "listening", level: "B2", audio: "I'm not against working from home, I just think we lose something when the team never meets in person.", prompt: "Ý người nói là gì?", options: ["Làm ở nhà cũng được, nhưng nhóm vẫn nên gặp trực tiếp", "Phản đối hoàn toàn việc làm ở nhà", "Muốn cả nhóm luôn làm ở nhà", "Không thích đồng nghiệp"] },
  { id: "l-b2-4", skill: "listening", level: "B2", audio: "The talk has been moved from the main hall to room 204, and it'll start half an hour later than planned.", prompt: "Điều gì đã thay đổi?", options: ["Cả phòng và giờ bắt đầu", "Chỉ có phòng", "Chỉ có giờ bắt đầu", "Người diễn thuyết"] },

  { id: "l-c1-1", skill: "listening", level: "C1", audio: "Had I known how demanding the role would be, I might have thought twice before accepting it.", prompt: "Người nói cảm thấy thế nào về công việc?", options: ["Vất vả hơn tưởng, hơi tiếc vì đã nhận", "Dễ đúng như mong đợi", "Đã từ chối công việc ngay", "Chưa biết gì về công việc"] },
  { id: "l-c1-2", skill: "listening", level: "C1", audio: "The figures look impressive on paper, but they gloss over the fact that most of the growth came from a single client.", prompt: "Người nói ngụ ý điều gì?", options: ["Số liệu đẹp nhưng che đi việc phụ thuộc một khách hàng", "Công ty có rất nhiều khách hàng mới", "Số liệu bị tính sai", "Tăng trưởng đến đều từ mọi khách hàng"] },
  { id: "l-c1-3", skill: "listening", level: "C1", audio: "She's hardly what you'd call a natural speaker, yet she held the audience's attention from start to finish.", prompt: "Câu nào đúng về cô ấy?", options: ["Không có khiếu nói nhưng vẫn cuốn hút khán giả", "Có khiếu nói bẩm sinh", "Làm khán giả chán", "Hầu như không nói gì"] },
  { id: "l-c1-4", skill: "listening", level: "C1", audio: "Rather than scrapping the project altogether, the board opted to scale it back and revisit it next year.", prompt: "Hội đồng đã quyết định gì?", options: ["Thu nhỏ dự án, xem lại vào năm sau", "Hủy hẳn dự án", "Mở rộng dự án", "Giữ nguyên dự án"] },
];
