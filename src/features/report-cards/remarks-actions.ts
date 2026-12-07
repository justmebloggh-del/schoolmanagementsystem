"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface ActionState {
  error?: string;
}

const remarkSchema = z.object({
  studentId: z.string().uuid(),
  termId: z.string().uuid(),
  conduct: z.string().max(200).optional(),
  classTeacherRemark: z.string().max(300).optional(),
  headRemark: z.string().max(300).optional(),
});

export type SaveReportCardRemarkInput = z.infer<typeof remarkSchema>;

// RLS (is_academic_staff on report_card_remarks) is the real gate here —
// same pattern as scores and attendance entry.
export async function saveReportCardRemarkAction(
  input: SaveReportCardRemarkInput,
): Promise<ActionState> {
  const parsed = remarkSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("report_card_remarks").upsert(
    {
      student_id: parsed.data.studentId,
      term_id: parsed.data.termId,
      conduct: parsed.data.conduct || null,
      class_teacher_remark: parsed.data.classTeacherRemark || null,
      head_remark: parsed.data.headRemark || null,
    },
    { onConflict: "term_id,student_id" },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/report-cards");
  return {};
}

const classRemarkEntrySchema = z.object({
  studentId: z.string().uuid(),
  conduct: z.string().max(200).optional(),
  classTeacherRemark: z.string().max(300).optional(),
  headRemark: z.string().max(300).optional(),
});

const classRemarksSchema = z.object({
  termId: z.string().uuid(),
  entries: z.array(classRemarkEntrySchema).min(1, "No students to save"),
});

export type SaveClassRemarksInput = z.infer<typeof classRemarksSchema>;

// Bulk upsert for the "Remarks & conduct" class-wide page — mirrors
// saveSubjectScoresAction's shape in src/features/examinations/actions.ts.
export async function saveClassRemarksAction(input: SaveClassRemarksInput): Promise<ActionState> {
  const parsed = classRemarksSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const rows = parsed.data.entries.map((entry) => ({
    term_id: parsed.data.termId,
    student_id: entry.studentId,
    conduct: entry.conduct || null,
    class_teacher_remark: entry.classTeacherRemark || null,
    head_remark: entry.headRemark || null,
  }));

  const supabase = await createClient();
  const { error } = await supabase
    .from("report_card_remarks")
    .upsert(rows, { onConflict: "term_id,student_id" });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/report-cards");
  revalidatePath("/report-cards/remarks");
  return {};
}
