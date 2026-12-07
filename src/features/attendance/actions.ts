"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  markAttendanceSchema,
  saveStudentTermAttendanceSchema,
  termAttendanceTotalSchema,
  type SaveStudentTermAttendanceInput,
  type TermAttendanceTotalInput,
} from "./validations";

export interface ActionState {
  error?: string;
}

export async function markAttendanceAction(
  classId: string,
  date: string,
  entries: { studentId: string; status: string }[],
): Promise<ActionState> {
  const parsed = markAttendanceSchema.safeParse({ classId, date, entries });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const rows = parsed.data.entries.map((entry) => ({
    class_id: parsed.data.classId,
    student_id: entry.studentId,
    date: parsed.data.date,
    status: entry.status,
    marked_by: user?.id ?? null,
  }));

  const { error } = await supabase
    .from("attendance_records")
    .upsert(rows, { onConflict: "student_id,date" });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/attendance");
  return {};
}

// A class-specific row (classId set) overrides the school-wide default
// (classId omitted) for that term. The unique indexes on
// term_attendance_totals are partial (one for class_id is null, one for
// class_id = x), so a plain upsert can't target them via onConflict —
// look the row up explicitly instead.
export async function setTermAttendanceTotalAction(
  input: TermAttendanceTotalInput,
): Promise<ActionState> {
  const parsed = termAttendanceTotalSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  let existing = supabase
    .from("term_attendance_totals")
    .select("id")
    .eq("term_id", parsed.data.termId);
  existing = parsed.data.classId
    ? existing.eq("class_id", parsed.data.classId)
    : existing.is("class_id", null);
  const { data: existingRow } = await existing.maybeSingle<{ id: string }>();

  const { error } = existingRow
    ? await supabase
        .from("term_attendance_totals")
        .update({ total_days: parsed.data.totalDays })
        .eq("id", existingRow.id)
    : await supabase.from("term_attendance_totals").insert({
        term_id: parsed.data.termId,
        class_id: parsed.data.classId ?? null,
        total_days: parsed.data.totalDays,
      });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/attendance/term-totals");
  revalidatePath("/report-cards");
  return {};
}

export async function saveStudentTermAttendanceAction(
  input: SaveStudentTermAttendanceInput,
): Promise<ActionState> {
  const parsed = saveStudentTermAttendanceSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const rows = parsed.data.entries.map((entry) => ({
    term_id: parsed.data.termId,
    class_id: parsed.data.classId,
    student_id: entry.studentId,
    days_present: entry.daysPresent,
  }));

  const supabase = await createClient();
  const { error } = await supabase
    .from("student_term_attendance")
    .upsert(rows, { onConflict: "term_id,student_id" });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/attendance/term-totals");
  revalidatePath("/report-cards");
  return {};
}
