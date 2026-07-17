"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { staffEditSchema } from "./validations";
import type { Role } from "@/types/database";

export interface ActionState {
  error?: string;
}

export async function updateStaffAction(
  staffId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = staffEditSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") || undefined,
    role: formData.get("role"),
    jobTitle: formData.get("jobTitle") || undefined,
    department: formData.get("department") || undefined,
    employmentDate: formData.get("employmentDate") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { fullName, phone, role, jobTitle, department, employmentDate } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone || null,
      role: role as Role,
      job_title: jobTitle || null,
      department: department || null,
      employment_date: employmentDate || null,
    })
    .eq("id", staffId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/staff");
  revalidatePath("/teachers");
  revalidatePath(`/staff/${staffId}`);
  return {};
}

export async function deactivateStaffAction(staffId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", staffId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/staff");
  revalidatePath("/teachers");
  revalidatePath(`/staff/${staffId}`);
}

export async function reactivateStaffAction(staffId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ deleted_at: null })
    .eq("id", staffId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/staff");
  revalidatePath("/teachers");
  revalidatePath(`/staff/${staffId}`);
}
