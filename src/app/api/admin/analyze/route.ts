import { handleAnalyzeRequest } from "@/features/admin/analyze-api";

// Reading a long PDF with the AI can take a while.
export const maxDuration = 120;

export function POST(request: Request) {
  return handleAnalyzeRequest(request);
}
