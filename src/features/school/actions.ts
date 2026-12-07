"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

export interface ActionState {
  error?: string;
}

const schoolProfileSchema = z.object({
  motto: z.string().max(200).optional(),
  headKgPrimaryName: z.string().max(120).optional(),
  headKgPrimaryTitle: z.string().min(1).max(60).optional(),
  headJhsName: z.string().max(120).optional(),
  headJhsTitle: z.string().min(1).max(60).optional(),
  admissionNumberPrefix: z.string().max(20).optional(),
});

// Motto and the two heads-of-section fields shown on GES report cards.
// Admin tiers only — same rule enforced by the schools RLS update policy.
export async function updateSchoolProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = schoolProfileSchema.safeParse({
    motto: formData.get("motto") || undefined,
    headKgPrimaryName: formData.get("headKgPrimaryName") || undefined,
    headKgPrimaryTitle: formData.get("headKgPrimaryTitle") || undefined,
    headJhsName: formData.get("headJhsName") || undefined,
    headJhsTitle: formData.get("headJhsTitle") || undefined,
    admissionNumberPrefix: formData.get("admissionNumberPrefix") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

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
    return { error: "Only administrators can edit the school profile" };
  }

  const { error } = await supabase
    .from("schools")
    .update({
      motto: parsed.data.motto || null,
      head_kg_primary_name: parsed.data.headKgPrimaryName || null,
      head_kg_primary_title: parsed.data.headKgPrimaryTitle || "Headteacher",
      head_jhs_name: parsed.data.headJhsName || null,
      head_jhs_title: parsed.data.headJhsTitle || "Headmaster",
      ...(parsed.data.admissionNumberPrefix
        ? { admission_number_prefix: parsed.data.admissionNumberPrefix }
        : {}),
    })
    .eq("id", profile.school_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/report-cards");
  revalidatePath("/students/new");
  return {};
}

const HEAD_SECTIONS = ["kg_primary", "jhs"] as const;
type HeadSection = (typeof HEAD_SECTIONS)[number];

// Admin-only, mirrors updateSchoolProfileAction's role gate. Writes the
// public signatures-bucket URL for one head-of-section's signature.
export async function updateHeadSignatureAction(
  section: HeadSection,
  signatureUrl: string,
): Promise<ActionState> {
  if (!HEAD_SECTIONS.includes(section)) {
    return { error: "Invalid section" };
  }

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
    return { error: "Only administrators can edit the school profile" };
  }

  const { error } = await supabase
    .from("schools")
    .update(
      section === "jhs"
        ? { head_jhs_signature_url: signatureUrl }
        : { head_kg_primary_signature_url: signatureUrl },
    )
    .eq("id", profile.school_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/report-cards");
  return {};
}

export async function approveMemberAction(profileId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: true })
    .eq("id", profileId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/settings");
}

export async function rejectMemberAction(profileId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").delete().eq("id", profileId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/settings");
}
