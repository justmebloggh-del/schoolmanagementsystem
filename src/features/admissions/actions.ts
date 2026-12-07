"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { applicationSchema } from "./validations";

export interface ActionState {
  error?: string;
  success?: boolean;
}

function parseApplication(formData: FormData) {
  return applicationSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    gender: formData.get("gender") || undefined,
    dateOfBirth: formData.get("dateOfBirth") || undefined,
    applyingForLevel: formData.get("applyingForLevel") || undefined,
    address: formData.get("address") || undefined,
    guardianName: formData.get("guardianName"),
    guardianRelationship: formData.get("guardianRelationship") || undefined,
    guardianPhone: formData.get("guardianPhone"),
    guardianEmail: formData.get("guardianEmail") || undefined,
    notes: formData.get("notes") || undefined,
  });
}

/** Public: called from /apply/[slug]. No auth required. */
export async function submitApplicationAction(
  slug: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseApplication(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Best-effort per-instance limit on the public endpoint (see lib/rate-limit).
  const ip = clientIp(await headers());
  if (!rateLimit(`apply:${ip}`, 5, 10 * 60_000).ok) {
    return { error: "Too many applications from this connection. Please try again in a few minutes." };
  }

  const supabase = await createClient();

  const { data: school, error: schoolError } = await supabase
    .rpc("get_public_school", { p_slug: slug })
    .maybeSingle();

  if (schoolError || !school) {
    return { error: "We couldn't find that school. Check the link and try again." };
  }

  const { firstName, lastName, gender, dateOfBirth, applyingForLevel, address, guardianName, guardianRelationship, guardianPhone, guardianEmail, notes } = parsed.data;

  const { error } = await supabase.from("admissions").insert({
    school_id: school.id,
    first_name: firstName,
    last_name: lastName,
    gender,
    date_of_birth: dateOfBirth || null,
    applying_for_level: applyingForLevel || null,
    address: address || null,
    guardian_name: guardianName,
    guardian_relationship: guardianRelationship || null,
    guardian_phone: guardianPhone,
    guardian_email: guardianEmail || null,
    notes: notes || null,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

/** Staff-entered: front desk logging a walk-in/paper application. */
export async function createApplicationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseApplication(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { firstName, lastName, gender, dateOfBirth, applyingForLevel, address, guardianName, guardianRelationship, guardianPhone, guardianEmail, notes } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("admissions").insert({
    first_name: firstName,
    last_name: lastName,
    gender,
    date_of_birth: dateOfBirth || null,
    applying_for_level: applyingForLevel || null,
    address: address || null,
    guardian_name: guardianName,
    guardian_relationship: guardianRelationship || null,
    guardian_phone: guardianPhone,
    guardian_email: guardianEmail || null,
    notes: notes || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admissions");
  redirect("/admissions");
}

export async function approveAdmissionAction(
  admissionId: string,
  classId?: string,
): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("approve_admission", {
    p_admission_id: admissionId,
    p_class_id: classId || null,
    // The dashboard's review dialog already resolves and displays the
    // auto-matched class, letting the reviewer override or clear it — that
    // choice (including "explicitly unassigned") must be final, not
    // silently re-guessed server-side.
    p_auto_match: false,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admissions");
  revalidatePath("/students");
  revalidatePath("/dashboard");
  return data;
}

export async function rejectAdmissionAction(admissionId: string, reason: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_admission", {
    p_admission_id: admissionId,
    p_reason: reason || null,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admissions");
}
