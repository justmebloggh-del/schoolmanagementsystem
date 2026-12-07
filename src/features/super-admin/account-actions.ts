"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { logBillingEvent } from "@/features/billing/notify";
import { requireSuperAdmin } from "./auth";

export interface CredentialsResult {
  error?: string;
  email?: string;
  password?: string;
}

export interface ActionState {
  error?: string;
}

// Same alphabet/shape as features/provisioning/actions.ts's
// generatePassword() — unambiguous characters, read out loud and typed
// from paper without confusion.
const PASSWORD_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generatePassword(length = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join("");
}

// Same primitive as resetAccountPasswordAction (provisioning/actions.ts),
// but callable against any school's account — a super admin isn't
// restricted to one tenant.
export async function resetSchoolAdminPasswordAction(profileId: string): Promise<CredentialsResult> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single<{ id: string; school_id: string | null }>();

  if (!profile) return { error: "Account not found" };

  const password = generatePassword();
  const { data: updated, error } = await admin.auth.admin.updateUserById(profileId, { password });

  if (error || !updated.user) {
    return { error: error?.message ?? "Could not reset the password" };
  }

  if (profile.school_id) {
    await logBillingEvent(profile.school_id, "admin_password_reset", { actorId: auth.userId, profileId });
  }

  return { email: updated.user.email ?? undefined, password };
}

// Same primitive as setAccountActiveAction (provisioning/actions.ts): the
// is_active flip cuts RLS access immediately, the ban blocks re-login.
export async function setSchoolAccountLockAction(profileId: string, locked: boolean): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single<{ id: string; school_id: string | null }>();

  if (!profile) return { error: "Account not found" };

  const { error: profileError } = await admin
    .from("profiles")
    .update({ is_active: !locked })
    .eq("id", profileId);
  if (profileError) return { error: profileError.message };

  const { error: banError } = await admin.auth.admin.updateUserById(profileId, {
    ban_duration: locked ? "876000h" : "none",
  });
  if (banError) return { error: banError.message };

  if (profile.school_id) {
    await logBillingEvent(profile.school_id, "admin_account_locked", {
      actorId: auth.userId,
      profileId,
      locked,
    });
  }

  revalidatePath("/super-admin/schools");
  return {};
}
