import { NextResponse } from "next/server";
import { AdminError, requireAdmin, audit } from "@/features/admin/lib/admin";
import { analyzeMaterial, type Material } from "@/features/admin/lib/admin-ai";
import { describeGeminiError, hasGemini } from "@/shared/ai/gemini";

// Vercel caps a function request body at 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
const TEXT = /\.(txt|csv|tsv|md|srt|vtt|json)$/i;
const BINARY: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/** Admin uploads a file or pastes text; Gemini extracts the vocabulary grouped by topic. Nothing is saved here. */
export async function handleAnalyzeRequest(req: Request) {
  let supabase;
  try {
    ({ supabase } = await requireAdmin());
  } catch (e) {
    return NextResponse.json({ error: e instanceof AdminError ? e.message : "Chưa đăng nhập." }, { status: 403 });
  }
  if (!hasGemini()) return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 503 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  const hint = String(form.get("hint") ?? "").slice(0, 500);
  const pasted = String(form.get("text") ?? "").trim();
  const file = form.get("file");

  let material: Material;
  let source: string;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "File lớn hơn 4MB. Hãy chia nhỏ file." }, { status: 413 });
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    source = file.name;
    if (TEXT.test(file.name)) {
      material = { text: await file.text() };
    } else if (BINARY[ext]) {
      material = { inlineData: { mimeType: BINARY[ext], data: Buffer.from(await file.arrayBuffer()).toString("base64") } };
    } else {
      return NextResponse.json({ error: "Chỉ nhận .txt, .csv, .md, .srt, .vtt, .pdf hoặc ảnh (.png, .jpg, .webp)." }, { status: 415 });
    }
  } else if (pasted.length >= 3) {
    material = { text: pasted.slice(0, 120_000) };
    source = String(form.get("source") ?? "").trim().slice(0, 120) || "văn bản dán vào";
  } else {
    return NextResponse.json({ error: "Hãy chọn một file hoặc dán nội dung." }, { status: 400 });
  }

  try {
    const groups = await analyzeMaterial(material, hint || undefined);
    if (!groups.length) return NextResponse.json({ error: "AI không tìm thấy từ vựng nào trong nội dung này." }, { status: 422 });
    await audit(supabase, "generate", "vocabulary", null, `Phân tích ${source}: ${groups.reduce((n, g) => n + g.words.length, 0)} từ`);
    return NextResponse.json({ groups, source });
  } catch (e) {
    return NextResponse.json({ error: describeGeminiError(e) }, { status: 502 });
  }
}
