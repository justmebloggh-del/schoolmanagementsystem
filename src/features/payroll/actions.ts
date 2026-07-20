"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { payrollRecordSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createPayrollRecordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = payrollRecordSchema.safeParse({
    profileId: formData.get("profileId"),
    period: formData.get("period"),
    baseSalary: formData.get("baseSalary"),
    allowances: formData.get("allowances") || 0,
    deductions: formData.get("deductions") || 0,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("payroll_records").insert({
    profile_id: parsed.data.profileId,
    period: parsed.data.period,
    base_salary: parsed.data.baseSalary,
    allowances: parsed.data.allowances,
    deductions: parsed.data.deductions,
    notes: parsed.data.notes || null,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "A record for that staff member and period already exists" };
    }
    return { error: error.message };
  }

  revalidatePath("/payroll");
  return {};
}

export async function markPayrollPaidAction(recordId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("payroll_records")
    .update({ status: "paid", paid_on: new Date().toISOString().slice(0, 10) })
    .eq("id", recordId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/payroll");
}
