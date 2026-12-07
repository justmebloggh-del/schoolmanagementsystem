"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { joinSchoolSchema, signInSchema, signUpSchema } from "./validations";
import { logAuthEvent } from "@/features/security/events";
import { isLoginLocked, isSignupRateLimited } from "@/features/security/rate-limit";

export interface AuthActionState {
  error?: string;
}

export async function signUpSchoolOwner(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    schoolName: formData.get("schoolName"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    referralCode: formData.get("referralCode") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (await isSignupRateLimited()) {
    return { error: "Too many attempts from this network. Please try again later." };
  }

  const { schoolName, fullName, email, password, referralCode } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        signup_role: "school_owner",
        school_name: schoolName,
        full_name: fullName,
        referral_code: referralCode || undefined,
      },
    },
  });

  await logAuthEvent({ email, eventType: "signup_attempt", metadata: { path: "create_school" } });

  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function joinSchool(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = joinSchoolSchema.safeParse({
    joinCode: formData.get("joinCode"),
    requestedRole: formData.get("requestedRole"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (await isSignupRateLimited()) {
    return { error: "Too many attempts from this network. Please try again later." };
  }

  const { joinCode, requestedRole, fullName, email, password } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        signup_role: "join_school",
        join_code: joinCode.toUpperCase(),
        requested_role: requestedRole,
        full_name: fullName,
      },
    },
  });

  await logAuthEvent({ email, eventType: "signup_attempt", metadata: { path: "join_school" } });

  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export interface SignInResult extends AuthActionState {
  mfaRequired?: boolean;
  factorId?: string;
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<SignInResult> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Checked before ever calling Supabase — a locked-out email never gets
  // to try its password against the real auth server.
  if (await isLoginLocked(parsed.data.email)) {
    return { error: "Too many failed attempts. Please try again in a few minutes." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    await logAuthEvent({ email: parsed.data.email, eventType: "failed_login" });
    return { error: error.message };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id")
    .eq("id", data.user.id)
    .single<{ school_id: string | null }>();

  await logAuthEvent({
    profileId: data.user.id,
    schoolId: profile?.school_id ?? null,
    email: parsed.data.email,
    eventType: "login",
  });

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.currentLevel !== "aal2" && aal.nextLevel === "aal2") {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totpFactor = factors?.all.find((f) => f.factor_type === "totp" && f.status === "verified");
    if (totpFactor) {
      // Session is established (aal1) but not yet elevated — the sign-in
      // page shows a code-entry step instead of redirecting.
      return { mfaRequired: true, factorId: totpFactor.id };
    }
  }

  // /portal reads the profile role and forwards to the right workspace.
  redirect("/portal");
}

export async function verifyMfaChallengeAction(
  factorId: string,
  code: string,
): Promise<AuthActionState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });

  if (error) {
    return { error: error.message };
  }

  redirect("/portal");
}

export async function signOut() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("school_id")
      .eq("id", user.id)
      .single<{ school_id: string | null }>();
    await logAuthEvent({
      profileId: user.id,
      schoolId: profile?.school_id ?? null,
      email: user.email ?? null,
      eventType: "logout",
    });
  }

  await supabase.auth.signOut();
  redirect("/sign-in");
}
