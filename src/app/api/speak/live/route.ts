import type { NextRequest } from "next/server";
import { handleLiveTokenRequest } from "@/features/speak/live-api";

export function POST(request: NextRequest) {
  return handleLiveTokenRequest(request);
}
