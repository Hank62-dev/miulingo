import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import type { LearnerDetail } from "@/features/admin/lib/learners";
import { LearnerReport, type LearnerLock } from "@/features/admin/components/learner-report";

export const metadata = { title: "Chi tiết học viên" };

export default async function AdminLearner({ params }: PageProps<"/admin/learners/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [{ data, error }, lock, { data: who }] = await Promise.all([
    supabase.rpc("admin_learner", { p_user: id.data }),
    supabase.rpc("admin_account_lock", { p_user: id.data }),
    supabase.from("profiles").select("role").eq("id", id.data).maybeSingle(),
  ]);
  if (error) throw new Error(`Không đọc được học viên này: ${error.message}`);
  if (!data) notFound();
  if (lock.error) throw new Error(`Không đọc được trạng thái khóa: ${lock.error.message}`);
  return <LearnerReport learner={data as unknown as LearnerDetail} now={new Date().getTime()} lock={lock.data as unknown as LearnerLock} lockable={!!who && who.role !== "admin"} />;
}
