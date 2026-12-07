"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";
import { academicYearSchema, termSchema } from "./validations";

export interface ActionState {
  error?: string;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, error: "Not signed in" } as const;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id")
    .eq("id", user.id)
    .single<{ role: Role; school_id: string | null }>();

  if (!profile?.school_id || !ADMIN_ROLES.includes(profile.role)) {
    return { supabase, error: "Only administrators can manage academic terms" } as const;
  }

  return { supabase, schoolId: profile.school_id } as const;
}

// Creates the academic year and its three terms (Term 1-3) in one step —
// matches how GES schools plan a year, and avoids a separate "add term"
// step for the common case.
export async function createAcademicYearAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = academicYearSchema.safeParse({
    name: formData.get("name"),
    startsOn: formData.get("startsOn") || undefined,
    endsOn: formData.get("endsOn") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await requireAdmin();
  if (admin.error) return { error: admin.error };
  const { supabase } = admin;

  const { data: year, error: yearError } = await supabase
    .from("academic_years")
    .insert({
      name: parsed.data.name,
      starts_on: parsed.data.startsOn || null,
      ends_on: parsed.data.endsOn || null,
    })
    .select("id")
    .single<{ id: string }>();

  if (yearError) {
    return { error: yearError.message };
  }

  const { error: termsError } = await supabase.from("terms").insert(
    [1, 2, 3].map((termNumber) => ({
      academic_year_id: year.id,
      name: `Term ${termNumber}`,
      term_number: termNumber,
    })),
  );

  if (termsError) {
    return { error: termsError.message };
  }

  revalidatePath("/settings");
  return {};
}

export async function updateTermAction(
  termId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = termSchema.safeParse({
    academicYearId: formData.get("academicYearId"),
    name: formData.get("name"),
    termNumber: formData.get("termNumber"),
    startsOn: formData.get("startsOn") || undefined,
    endsOn: formData.get("endsOn") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await requireAdmin();
  if (admin.error) return { error: admin.error };
  const { supabase } = admin;

  const { error } = await supabase
    .from("terms")
    .update({
      name: parsed.data.name,
      starts_on: parsed.data.startsOn || null,
      ends_on: parsed.data.endsOn || null,
    })
    .eq("id", termId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  return {};
}

export async function setCurrentTermAction(termId: string): Promise<ActionState> {
  const admin = await requireAdmin();
  if (admin.error) return { error: admin.error };
  const { supabase } = admin;

  // The enforce_single_current_term trigger unsets any other current term
  // in the school, so this is a single-row update.
  const { error } = await supabase.from("terms").update({ is_current: true }).eq("id", termId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return {};
}

export async function deleteAcademicYearAction(academicYearId: string) {
  const admin = await requireAdmin();
  if (admin.error) throw new Error(admin.error);
  const { supabase } = admin;

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("academic_years")
    .update({ deleted_at: now })
    .eq("id", academicYearId);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from("terms").update({ deleted_at: now }).eq("academic_year_id", academicYearId);

  revalidatePath("/settings");
}
