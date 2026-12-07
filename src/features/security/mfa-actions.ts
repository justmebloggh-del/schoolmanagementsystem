"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";
import { logAuthEvent } from "./events";

// MFA is scoped to the roles the brief calls out (Super Admin, School
// Owner, School Administrator, Finance/accountant) — enforced here too,
// not just by which page shows the enroll button, since a direct action
// call would otherwise bypass a UI-only gate.
const MFA_ELIGIBLE_ROLES: Role[] = [...ADMIN_ROLES, "accountant", "super_admin"];

async function requireMfaEligible(): Promise<
  { userId: string; schoolId: string | null } | { error: string }
> {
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

  if (!profile || !MFA_ELIGIBLE_ROLES.includes(profile.role)) {
    return { error: "Two-factor authentication isn't available for your role" };
  }
  return { userId: user.id, schoolId: profile.school_id };
}

// Unambiguous alphabet, same shape as provisioning's password generator —
// backup codes get read off a printed sheet, so 0/O/1/l/I are excluded.
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function generateBackupCode(): string {
  const bytes = randomBytes(10);
  const raw = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `${raw.slice(0, 5)}-${raw.slice(5, 10)}`;
}

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export interface ActionState {
  error?: string;
}

export interface BackupCodesResult {
  error?: string;
  codes?: string[];
}

// Regenerating invalidates every previous code — same "share once, can't
// be shown again" contract as password resets elsewhere in the app.
export async function generateBackupCodesAction(): Promise<BackupCodesResult> {
  const auth = await requireMfaEligible();
  if ("error" in auth) return { error: auth.error };

  const codes = Array.from({ length: 10 }, generateBackupCode);
  const admin = createAdminClient();

  await admin.from("mfa_backup_codes").delete().eq("profile_id", auth.userId);
  const { error } = await admin.from("mfa_backup_codes").insert(
    codes.map((code) => ({ profile_id: auth.userId, code_hash: hashCode(code) })),
  );
  if (error) return { error: error.message };

  await logAuthEvent({
    profileId: auth.userId,
    schoolId: auth.schoolId,
    eventType: "backup_codes_generated",
  });

  return { codes };
}

export interface VerifyBackupCodeResult {
  error?: string;
  success?: boolean;
}

// Fallback MFA-challenge path when the authenticator app isn't available.
// Marks the code used so it can never be replayed.
export async function verifyBackupCodeAction(code: string): Promise<VerifyBackupCodeResult> {
  const auth = await requireMfaEligible();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: match } = await admin
    .from("mfa_backup_codes")
    .select("id")
    .eq("profile_id", auth.userId)
    .eq("code_hash", hashCode(code.trim()))
    .is("used_at", null)
    .maybeSingle<{ id: string }>();

  if (!match) return { error: "That backup code is invalid or has already been used" };

  await admin.from("mfa_backup_codes").update({ used_at: new Date().toISOString() }).eq("id", match.id);
  await logAuthEvent({
    profileId: auth.userId,
    schoolId: auth.schoolId,
    eventType: "backup_code_used",
  });

  return { success: true };
}

export interface TotpFactorSummary {
  id: string;
  status: "verified" | "unverified";
  createdAt: string;
}

export async function listMyTotpFactorsAction(): Promise<TotpFactorSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  return (data?.all ?? [])
    .filter((f) => f.factor_type === "totp")
    .map((f) => ({ id: f.id, status: f.status, createdAt: f.created_at }));
}

export interface EnrollTotpResult {
  error?: string;
  factorId?: string;
  qrCode?: string;
  secret?: string;
}

// Runs as a Server Action (not a client-side supabase call) purely so the
// confirm step below can log an mfa_enabled auth event centrally, the same
// place every other auth event gets written.
export async function enrollTotpAction(): Promise<EnrollTotpResult> {
  const auth = await requireMfaEligible();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();

  // Clean up any abandoned enrollment first — the UI only offers this
  // button when there's no *verified* factor, so anything left over here
  // is an unfinished attempt, not an active 2FA method. Without this, a
  // user who starts enrollment, closes the dialog, and tries again would
  // hit a uniqueness error and never be able to enroll again.
  const { data: existing } = await supabase.auth.mfa.listFactors();
  for (const factor of existing?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });

  if (error) return { error: error.message };
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

export async function confirmTotpEnrollmentAction(
  factorId: string,
  code: string,
): Promise<ActionState> {
  const auth = await requireMfaEligible();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  if (error) return { error: error.message };

  await logAuthEvent({ profileId: auth.userId, schoolId: auth.schoolId, eventType: "mfa_enabled" });
  revalidatePath("/settings/security");
  return {};
}

export async function unenrollFactorAction(factorId: string): Promise<ActionState> {
  const auth = await requireMfaEligible();
  if ("error" in auth) return { error: auth.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) return { error: error.message };

  await logAuthEvent({ profileId: auth.userId, schoolId: auth.schoolId, eventType: "mfa_disabled" });
  revalidatePath("/settings/security");
  return {};
}
