import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import type { LearnerDetail } from "@/features/admin/lib/learners";
import { LearnerReport } from "@/features/admin/components/learner-report";

export const metadata = { title: "Chi tiết học viên" };

export default async function AdminLearner({ params }: PageProps<"/admin/learners/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_learner", { p_user: id.data });
  if (error) throw new Error(`Không đọc được học viên này: ${error.message}`);
  if (!data) notFound();
  return <LearnerReport learner={data as unknown as LearnerDetail} now={new Date().getTime()} />;
}
