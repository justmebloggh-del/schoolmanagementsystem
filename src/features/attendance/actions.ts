"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { markAttendanceSchema } from "./validations";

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
