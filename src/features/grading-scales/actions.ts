"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";
import { gradingScaleSchema, type GradingScaleInput } from "./validations";

export interface ActionState {
  error?: string;
}

export async function updateGradingScaleAction(input: GradingScaleInput): Promise<ActionState> {
  const parsed = gradingScaleSchema.safeParse(input);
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
    return { error: "Only administrators can edit grading scales" };
  }

  const { error } = await supabase
    .from("grading_scales")
    .update({ bands: parsed.data.bands })
    .eq("school_id", profile.school_id)
    .eq("scale_type", parsed.data.scaleType);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/report-cards");
  return {};
}
