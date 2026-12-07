"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { examSchema, saveSubjectScoresSchema, type SaveSubjectScoresInput } from "./validations";

export interface ActionState {
  error?: string;
}

function parseExamForm(formData: FormData) {
  return examSchema.safeParse({
    name: formData.get("name"),
    classId: formData.get("classId"),
    termId: formData.get("termId") || undefined,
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
    term_id: parsed.data.termId || null,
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
      term_id: parsed.data.termId || null,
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
  return {};
}

// Bulk upsert of GES SBA scores for one class+subject+term. Class-work
// totals/scaling/final score are computed by the subject_scores DB trigger,
// never set here — this only writes the raw entered values.
export async function saveSubjectScoresAction(
  input: SaveSubjectScoresInput,
): Promise<ActionState> {
  const parsed = saveSubjectScoresSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const rows = parsed.data.entries.map((entry) => ({
    term_id: parsed.data.termId,
    class_id: parsed.data.classId,
    subject_id: parsed.data.subjectId,
    student_id: entry.studentId,
    class_score_1: entry.classScore1 ?? null,
    class_score_2: entry.classScore2 ?? null,
    class_score_3: entry.classScore3 ?? null,
    class_score_4: entry.classScore4 ?? null,
    exam_score: entry.examScore ?? null,
    recorded_by: user?.id ?? null,
  }));

  const { error } = await supabase
    .from("subject_scores")
    .upsert(rows, { onConflict: "term_id,student_id,subject_id" });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/examinations/scores");
  revalidatePath("/report-cards");
  return {};
}
