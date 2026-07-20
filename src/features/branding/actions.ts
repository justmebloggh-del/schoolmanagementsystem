"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

export interface ActionState {
  error?: string;
}

const brandingSchema = z.object({
  logoUrl: z.string().url().max(500).optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #0F4C81")
    .optional(),
});

// Admin tiers only — the schools RLS update policy enforces the same rule
// at the database level, so students/staff can't bypass this via the API.
export async function updateBrandingAction(input: {
  logoUrl?: string;
  primaryColor?: string;
}): Promise<ActionState> {
  const parsed = brandingSchema.safeParse(input);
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
    return { error: "Only administrators can change branding" };
  }

  if (!parsed.data.logoUrl && !parsed.data.primaryColor) {
    return { error: "Nothing to update" };
  }

  const { error } = await supabase
    .from("schools")
    .update({
      ...(parsed.data.logoUrl ? { logo_url: parsed.data.logoUrl } : {}),
      ...(parsed.data.primaryColor ? { primary_color: parsed.data.primaryColor } : {}),
    })
    .eq("id", profile.school_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return {};
}
