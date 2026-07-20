"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { examSchema, saveResultsSchema, type SaveResultsInput } from "./validations";

export interface ActionState {
  error?: string;
}

function parseExamForm(formData: FormData) {
  return examSchema.safeParse({
    name: formData.get("name"),
    classId: formData.get("classId"),
    examType: formData.get("examType"),
    term: formData.get("term") || undefined,
    examDate: formData.get("examDate") || undefined,
    attachmentPath: formData.get("attachmentPath") || undefined,
  });
}

export async function createExamAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseExamForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("exams").insert({
    name: parsed.data.name,
    class_id: parsed.data.classId,
    exam_type: parsed.data.examType,
    term: parsed.data.term || null,
    exam_date: parsed.data.examDate || null,
    attachment_path: parsed.data.attachmentPath || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/examinations");
  return {};
}

export async function updateExamAction(
  examId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseExamForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("exams")
    .update({
      name: parsed.data.name,
      class_id: parsed.data.classId,
      exam_type: parsed.data.examType,
      term: parsed.data.term || null,
      exam_date: parsed.data.examDate || null,
      ...(parsed.data.attachmentPath
        ? { attachment_path: parsed.data.attachmentPath }
        : {}),
    })
    .eq("id", examId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/examinations");
  revalidatePath(`/examinations/${examId}`);
  return {};
}

export async function deleteExamAction(examId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("exams")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", examId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/examinations");
}

export async function saveResultsAction(input: SaveResultsInput): Promise<ActionState> {
  const parsed = saveResultsSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const rows = parsed.data.entries.map((entry) => ({
    exam_id: parsed.data.examId,
    student_id: entry.studentId,
    subject_id: parsed.data.subjectId,
    score: entry.score,
    max_score: parsed.data.maxScore,
    remarks: entry.remarks || null,
  }));

  const { error } = await supabase
    .from("exam_results")
    .upsert(rows, { onConflict: "exam_id,student_id,subject_id" });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/examinations/${parsed.data.examId}`);
  return {};
}
