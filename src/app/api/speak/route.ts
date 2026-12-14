import type { NextRequest } from "next/server";
import { handleSpeakRequest } from "@/features/speak/api";

export function POST(request: NextRequest) {
  return handleSpeakRequest(request);
}
