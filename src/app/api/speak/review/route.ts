import type { NextRequest } from "next/server";
import { handleCallReview } from "@/features/speak/review-api";

export function POST(request: NextRequest) {
  return handleCallReview(request);
}
