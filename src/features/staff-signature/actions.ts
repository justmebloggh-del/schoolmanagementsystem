"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

export interface ActionState {
  error?: string;
}

// Any signed-in staff member updates their own signature — RLS on the
// `signatures` storage bucket already enforces "own path only" for the
// upload itself; this just writes the resulting public URL onto the
// caller's own profile row.
export async function updateOwnSignatureAction(signatureUrl: string): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { error } = await supabase
    .from("profiles")
    .update({ signature_url: signatureUrl })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/teacher/profile");
  revalidatePath("/report-cards");
  return {};
}

// Admin sets or replaces any staff member's signature (Staff edit page).
export async function updateStaffSignatureAction(
  staffId: string,
  signatureUrl: string,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id")
    .eq("id", user.id)
    .single<{ role: Role; school_id: string | null }>();

  if (!profile?.school_id || !ADMIN_ROLES.includes(profile.role)) {
    return { error: "Only administrators can set a staff member's signature" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ signature_url: signatureUrl })
    .eq("id", staffId)
    .eq("school_id", profile.school_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/staff/${staffId}`);
  revalidatePath(`/staff/${staffId}/edit`);
  revalidatePath("/report-cards");
  return {};
}
