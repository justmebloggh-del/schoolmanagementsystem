"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { subjectSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createSubjectAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = subjectSchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code") || undefined,
    teacherId: formData.get("teacherId") || undefined,
    stages: formData.getAll("stages"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("subjects").insert({
    name: parsed.data.name,
    code: parsed.data.code || null,
    teacher_id: parsed.data.teacherId || null,
    stages: parsed.data.stages ?? [],
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/subjects");
  return {};
}

export async function updateSubjectAction(
  subjectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = subjectSchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code") || undefined,
    teacherId: formData.get("teacherId") || undefined,
    stages: formData.getAll("stages"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("subjects")
    .update({
      name: parsed.data.name,
      code: parsed.data.code || null,
      teacher_id: parsed.data.teacherId || null,
      stages: parsed.data.stages ?? [],
    })
    .eq("id", subjectId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/subjects");
  return {};
}

// Subjects with recorded scores can't be deleted — untick all stages to
// retire it instead (keeps historical report cards intact).
export async function deleteSubjectAction(subjectId: string) {
  const supabase = await createClient();

  const { count: scoreCount } = await supabase
    .from("subject_scores")
    .select("id", { count: "exact", head: true })
    .eq("subject_id", subjectId);

  if ((scoreCount ?? 0) > 0) {
    throw new Error("Subjects with recorded scores can't be deleted — untick all stages to retire it instead.");
  }

  const { error } = await supabase
    .from("subjects")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", subjectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/subjects");
}
