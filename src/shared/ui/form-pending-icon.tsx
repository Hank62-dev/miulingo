"use client";

import { useFormStatus } from "react-dom";
import { Loader2, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/** A submit button's icon that turns into a spinner while its form's action runs. */
export function FormPendingIcon({ icon: Icon, className = "h-4 w-4" }: { icon: LucideIcon; className?: string }) {
  const { pending } = useFormStatus();
  return pending ? <Loader2 className={cn(className, "animate-spin")} aria-label="Đang xử lý" /> : <Icon className={className} />;
}
