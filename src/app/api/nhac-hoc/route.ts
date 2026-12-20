import type { NextRequest } from "next/server";
import { handleReminders } from "@/features/reminders/api";

export const maxDuration = 60;

export function POST(request: NextRequest) {
  return handleReminders(request);
}
