"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_ROLES, ASSIGNABLE_STAFF_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

export interface CredentialsResult {
  error?: string;
  email?: string;
  password?: string;
}

// Unambiguous alphabet (no 0/O, 1/l/I) — credentials get read out loud
// and typed from paper.
const PASSWORD_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generatePassword(length = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join("");
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Only school admins may provision accounts. Returns the admin's school or
// an error string.
async function requireAdmin(): Promise<
  { schoolId: string; adminId: string } | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id, is_active")
    .eq("id", user.id)
    .single<{ role: Role; school_id: string | null; is_active: boolean }>();

  if (!profile?.is_active || !profile.school_id || !ADMIN_ROLES.includes(profile.role)) {
    return { error: "Only administrators can manage accounts" };
  }
  return { schoolId: profile.school_id, adminId: user.id };
}

export async function provisionStudentAccountAction(
  studentId: string,
): Promise<CredentialsResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: student } = await admin
    .from("students")
    .select("id, school_id, student_code, first_name, last_name, profile_id, school:school_id(slug)")
    .eq("id", studentId)
    .single<{
      id: string;
      school_id: string;
      student_code: string;
      first_name: string;
      last_name: string;
      profile_id: string | null;
      school: { slug: string } | null;
    }>();

  if (!student || student.school_id !== auth.schoolId) {
    return { error: "Student not found in your school" };
  }
  if (student.profile_id) {
    return { error: "This student already has a portal account. Use Reset password instead." };
  }

  const email = `${slugify(student.student_code)}@${student.school?.slug ?? "school"}.gaffer.app`;
  const password = generatePassword();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { provisioned: "student", student_id: student.id },
  });

  if (createError || !created.user) {
    return { error: createError?.message ?? "Could not create the account" };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    school_id: student.school_id,
    role: "student",
    full_name: `${student.first_name} ${student.last_name}`,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: profileError.message };
  }

  const { error: linkError } = await admin
    .from("students")
    .update({ profile_id: created.user.id })
    .eq("id", student.id);

  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: linkError.message };
  }

  revalidatePath(`/students/${studentId}`);
  return { email, password };
}

export interface ParentAccountResult extends CredentialsResult {
  linkedExisting?: boolean;
}

/**
 * Creates (or links) a parent portal login for a guardian. The username is the
 * guardian's own email if on file, otherwise their phone number at the school's
 * Gaffer domain. A parent with children recorded as separate guardian rows is
 * linked to the one login rather than getting a second account.
 */
export async function provisionParentAccountAction(guardianId: string): Promise<ParentAccountResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: guardian } = await admin
    .from("guardians")
    .select("id, school_id, full_name, phone, email, profile_id, school:school_id(slug)")
    .eq("id", guardianId)
    .single<{ id: string; school_id: string; full_name: string; phone: string | null; email: string | null; profile_id: string | null; school: { slug: string } | null }>();

  if (!guardian || guardian.school_id !== auth.schoolId) return { error: "Guardian not found in your school" };
  if (guardian.profile_id) return { error: "This guardian already has a login. Use Reset password instead." };

  const phoneDigits = (guardian.phone ?? "").replace(/[^\d]/g, "");
  const email = guardian.email?.trim().toLowerCase() || (phoneDigits ? `${phoneDigits}@${guardian.school?.slug ?? "school"}.gaffer.app` : "");
  if (!email) return { error: "Add an email address or phone number for this guardian first" };

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("school_id", auth.schoolId)
    .eq("role", "parent")
    .eq("email", email)
    .maybeSingle<{ id: string }>();
  if (existing) {
    const { error } = await admin.from("guardians").update({ profile_id: existing.id }).eq("id", guardian.id);
    if (error) return { error: error.message };
    revalidatePath("/students");
    return { linkedExisting: true, email };
  }

  const password = generatePassword();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { provisioned: "parent", guardian_id: guardian.id },
  });
  if (createError || !created.user) return { error: createError?.message ?? "Could not create the account" };

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    school_id: guardian.school_id,
    role: "parent",
    full_name: guardian.full_name,
    email,
    is_active: true,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: profileError.message };
  }

  const { error: linkError } = await admin.from("guardians").update({ profile_id: created.user.id }).eq("id", guardian.id);
  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: linkError.message };
  }

  revalidatePath("/students");
  return { email, password };
}

export async function provisionStaffAccountAction(
  fullName: string,
  role: string,
): Promise<CredentialsResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  if (!fullName.trim()) return { error: "Full name is required" };
  if (!ASSIGNABLE_STAFF_ROLES.includes(role as Role)) {
    return { error: "That role cannot be assigned" };
  }

  const admin = createAdminClient();
  const { data: school } = await admin
    .from("schools")
    .select("slug")
    .eq("id", auth.schoolId)
    .single<{ slug: string }>();

  // Derive a unique local-part from the name; suffix on collision.
  const base = slugify(fullName) || "staff";
  let email = `${base}@${school?.slug ?? "school"}.gaffer.app`;
  const password = generatePassword();

  let created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { provisioned: "staff" },
  });

  if (created.error?.message.toLowerCase().includes("already")) {
    email = `${base}-${Math.floor(100 + Math.random() * 900)}@${school?.slug ?? "school"}.gaffer.app`;
    created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { provisioned: "staff" },
    });
  }

  if (created.error || !created.data.user) {
    return { error: created.error?.message ?? "Could not create the account" };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.data.user.id,
    school_id: auth.schoolId,
    role: role as Role,
    full_name: fullName.trim(),
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    return { error: profileError.message };
  }

  revalidatePath("/staff");
  return { email, password };
}

// Works for both students (via their linked profile) and staff.
export async function resetAccountPasswordAction(
  profileId: string,
): Promise<CredentialsResult> {
  const auth = await requireAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single<{ id: string; school_id: string | null }>();

  if (!profile || profile.school_id !== auth.schoolId) {
    return { error: "Account not found in your school" };
  }

  const password = generatePassword();
  const { data: updated, error } = await admin.auth.admin.updateUserById(profileId, {
    password,
  });

  if (error || !updated.user) {
    return { error: error?.message ?? "Could not reset the password" };
  }

  return { email: updated.user.email ?? undefined, password };
}

export async function setAccountActiveAction(profileId: string, active: boolean) {
  const auth = await requireAdmin();
  if ("error" in auth) throw new Error(auth.error);

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, school_id")
    .eq("id", profileId)
    .single<{ id: string; school_id: string | null }>();

  if (!profile || profile.school_id !== auth.schoolId) {
    throw new Error("Account not found in your school");
  }

  // is_active gates every RLS helper (current_school_id etc.), so flipping
  // it cuts data access immediately; banning also blocks re-login.
  const { error } = await admin
    .from("profiles")
    .update({ is_active: active })
    .eq("id", profileId);
  if (error) throw new Error(error.message);

  await admin.auth.admin.updateUserById(profileId, {
    ban_duration: active ? "none" : "876000h",
  });

  revalidatePath("/students");
  revalidatePath("/staff");
}
