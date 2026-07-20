"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { feePaymentSchema, feeStructureSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createFeeStructureAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = feeStructureSchema.safeParse({
    name: formData.get("name"),
    amount: formData.get("amount"),
    term: formData.get("term") || undefined,
    classId: formData.get("classId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("fee_structures").insert({
    name: parsed.data.name,
    amount: parsed.data.amount,
    term: parsed.data.term || null,
    class_id: parsed.data.classId || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/finance");
  return {};
}

export async function deleteFeeStructureAction(feeStructureId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("fee_structures")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", feeStructureId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/finance");
}

export async function recordFeePaymentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = feePaymentSchema.safeParse({
    studentId: formData.get("studentId"),
    feeStructureId: formData.get("feeStructureId") || undefined,
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference") || undefined,
    notes: formData.get("notes") || undefined,
    paidOn: formData.get("paidOn") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("fee_payments").insert({
    student_id: parsed.data.studentId,
    fee_structure_id: parsed.data.feeStructureId || null,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reference: parsed.data.reference || null,
    notes: parsed.data.notes || null,
    paid_on: parsed.data.paidOn || undefined,
    recorded_by: user?.id ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/finance");
  return {};
}
