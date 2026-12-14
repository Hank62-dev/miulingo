import type { NextRequest } from "next/server";
import { handleDictionaryRequest } from "@/features/watch/dictionary-api";

export function GET(request: NextRequest) {
  return handleDictionaryRequest(request);
}
