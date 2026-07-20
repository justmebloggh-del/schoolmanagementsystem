"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { healthVisitSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function recordVisitAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = healthVisitSchema.safeParse({
    studentId: formData.get("studentId"),
    visitDate: formData.get("visitDate") || undefined,
    complaint: formData.get("complaint"),
    treatment: formData.get("treatment") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("health_visits").insert({
    student_id: parsed.data.studentId,
    visit_date: parsed.data.visitDate || undefined,
    complaint: parsed.data.complaint,
    treatment: parsed.data.treatment || null,
    notes: parsed.data.notes || null,
    recorded_by: user?.id ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/health-centre");
  return {};
}
