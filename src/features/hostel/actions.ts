"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { allocationSchema, hostelSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createHostelAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = hostelSchema.safeParse({
    name: formData.get("name"),
    capacity: formData.get("capacity") || undefined,
    wardenName: formData.get("wardenName") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("hostels").insert({
    name: parsed.data.name,
    capacity: parsed.data.capacity ?? null,
    warden_name: parsed.data.wardenName || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/hostel");
  return {};
}

export async function allocateStudentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = allocationSchema.safeParse({
    hostelId: formData.get("hostelId"),
    studentId: formData.get("studentId"),
    room: formData.get("room") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { count: existing } = await supabase
    .from("hostel_allocations")
    .select("id", { count: "exact", head: true })
    .eq("student_id", parsed.data.studentId)
    .is("released_on", null);

  if ((existing ?? 0) > 0) {
    return { error: "That student already has an active hostel allocation" };
  }

  const { error } = await supabase.from("hostel_allocations").insert({
    hostel_id: parsed.data.hostelId,
    student_id: parsed.data.studentId,
    room: parsed.data.room || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/hostel");
  return {};
}

export async function releaseAllocationAction(allocationId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("hostel_allocations")
    .update({ released_on: new Date().toISOString().slice(0, 10) })
    .eq("id", allocationId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/hostel");
}
