"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { timetableSlotSchema, type TimetableSlotInput } from "./validations";

export interface ActionState {
  error?: string;
}

// subjectId: null clears the cell — deletes the row rather than leaving a
// dangling slot with no subject.
export async function setTimetableSlotAction(input: TimetableSlotInput): Promise<ActionState> {
  const parsed = timetableSlotSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { classId, dayOfWeek, periodNumber, subjectId } = parsed.data;

  if (subjectId === null) {
    const { error } = await supabase
      .from("timetable_slots")
      .delete()
      .eq("class_id", classId)
      .eq("day_of_week", dayOfWeek)
      .eq("period_number", periodNumber);

    if (error) {
      return { error: error.message };
    }
  } else {
    const { error } = await supabase.from("timetable_slots").upsert(
      { class_id: classId, day_of_week: dayOfWeek, period_number: periodNumber, subject_id: subjectId },
      { onConflict: "class_id,day_of_week,period_number" },
    );

    if (error) {
      return { error: error.message };
    }
  }

  revalidatePath("/timetable");
  revalidatePath("/teacher/timetable");
  revalidatePath("/student/timetable");
  return {};
}
