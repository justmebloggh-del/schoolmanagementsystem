"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Result = { error?: string };

const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);

async function ctx() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

function done(path: string, error?: { message: string } | null): Result {
  if (error) return { error: error.message };
  revalidatePath(path);
  return {};
}

// ---- Payment proofs ------------------------------------------------------
export async function recordProofAction(fd: FormData): Promise<Result> {
  const studentId = str(fd.get("studentId"));
  const amount = Number(str(fd.get("amount")));
  if (!studentId) return { error: "Choose a student" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount above zero" };
  const { supabase, userId } = await ctx();
  const { error } = await supabase.from("payment_proofs").insert({
    student_id: studentId,
    amount,
    method: str(fd.get("method")) ?? "mobile_money",
    reference: str(fd.get("reference")),
    submitted_by: userId,
  });
  return done("/finance/proofs", error);
}

export async function confirmProofAction(id: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.rpc("confirm_payment_proof", { p_proof_id: id });
  return done("/finance/proofs", error);
}

export async function rejectProofAction(id: string, reason?: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.rpc("reject_payment_proof", { p_proof_id: id, p_reason: reason ?? "" });
  return done("/finance/proofs", error);
}

// ---- Incidents -----------------------------------------------------------
export async function recordIncidentAction(fd: FormData): Promise<Result> {
  const studentId = str(fd.get("studentId"));
  const description = str(fd.get("description"));
  if (!studentId || !description) return { error: "Student and description are required" };
  const { supabase, userId } = await ctx();
  const { error } = await supabase.from("incident_records").insert({
    student_id: studentId,
    description,
    kind: str(fd.get("kind")) ?? "accident",
    location: str(fd.get("location")),
    action_taken: str(fd.get("actionTaken")),
    incident_date: str(fd.get("incidentDate")) ?? undefined,
    recorded_by: userId,
  });
  return done("/incidents", error);
}

export async function signOffIncidentAction(id: string): Promise<Result> {
  const { supabase, userId } = await ctx();
  const { error } = await supabase
    .from("incident_records")
    .update({ status: "signed_off", signed_off_by: userId })
    .eq("id", id);
  return done("/incidents", error);
}

export async function markIncidentNotifiedAction(id: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.from("incident_records").update({ parent_notified: true }).eq("id", id);
  return done("/incidents", error);
}

// ---- Exeats --------------------------------------------------------------
export async function recordExeatAction(fd: FormData): Promise<Result> {
  const studentId = str(fd.get("studentId"));
  if (!studentId) return { error: "Choose a student" };
  const { supabase, userId } = await ctx();
  const ret = str(fd.get("expectedReturn"));
  const { error } = await supabase.from("exeats").insert({
    student_id: studentId,
    reason: str(fd.get("reason")),
    collected_by: str(fd.get("collectedBy")),
    expected_return_at: ret ? new Date(ret).toISOString() : null,
    recorded_by: userId,
  });
  return done("/exeats", error);
}

export async function markExeatReturnedAction(id: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.from("exeats").update({ returned_at: new Date().toISOString() }).eq("id", id);
  return done("/exeats", error);
}

// ---- Waitlist ------------------------------------------------------------
export async function addToWaitlistAction(admissionId: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.rpc("add_to_waitlist", { p_admission_id: admissionId });
  return done("/admissions/waitlist", error);
}

export async function markOfferedAction(id: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.from("admission_waitlist").update({ offered_at: new Date().toISOString() }).eq("id", id);
  return done("/admissions/waitlist", error);
}

// ---- Enrolment checklist -------------------------------------------------
export async function addChecklistItemAction(fd: FormData): Promise<Result> {
  const studentId = str(fd.get("studentId"));
  const label = str(fd.get("label"));
  if (!studentId || !label) return { error: "Student and item are required" };
  const { supabase } = await ctx();
  const { error } = await supabase.from("enrolment_checklist_items").insert({ student_id: studentId, label });
  return done("/enrolment-checklist", error);
}

export async function completeChecklistItemAction(id: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase
    .from("enrolment_checklist_items")
    .update({ done: true, done_at: new Date().toISOString() })
    .eq("id", id);
  return done("/enrolment-checklist", error);
}

// ---- Staff clock-in and documents ---------------------------------------
export async function clockInAction(): Promise<Result> {
  const { supabase, userId } = await ctx();
  if (!userId) return { error: "Not signed in" };
  const { data: open } = await supabase
    .from("staff_clockings")
    .select("id")
    .eq("profile_id", userId)
    .is("clock_out", null)
    .limit(1);
  if (open && open.length > 0) return { error: "You are already clocked in" };
  const { error } = await supabase.from("staff_clockings").insert({ profile_id: userId });
  return done("/staff-attendance", error);
}

export async function clockOutAction(): Promise<Result> {
  const { supabase, userId } = await ctx();
  if (!userId) return { error: "Not signed in" };
  const { data, error } = await supabase
    .from("staff_clockings")
    .update({ clock_out: new Date().toISOString() })
    .eq("profile_id", userId)
    .is("clock_out", null)
    .select("id");
  if (!error && (!data || data.length === 0)) return { error: "You are not clocked in" };
  return done("/staff-attendance", error);
}

export async function addStaffDocumentAction(fd: FormData): Promise<Result> {
  const profileId = str(fd.get("profileId"));
  const title = str(fd.get("title"));
  if (!profileId || !title) return { error: "Staff member and title are required" };
  const { supabase } = await ctx();
  const { error } = await supabase.from("staff_documents").insert({
    profile_id: profileId,
    title,
    doc_type: str(fd.get("docType")) ?? "other",
    expires_on: str(fd.get("expiresOn")),
  });
  return done("/staff-attendance", error);
}

// ---- Results release -----------------------------------------------------
/** Nothing reaches parents until the school presses Release. Admin roles only (enforced by RLS). */
export async function releaseResultsAction(classId: string, termId: string): Promise<Result> {
  if (!classId || !termId) return { error: "Choose a class and a term first" };
  const { supabase, userId } = await ctx();
  const { error } = await supabase
    .from("report_releases")
    .upsert({ class_id: classId, term_id: termId, released_by: userId }, { onConflict: "term_id,class_id", ignoreDuplicates: true });
  return done("/report-cards", error);
}

export async function withdrawResultsAction(classId: string, termId: string): Promise<Result> {
  const { supabase } = await ctx();
  const { error } = await supabase.from("report_releases").delete().eq("class_id", classId).eq("term_id", termId);
  return done("/report-cards", error);
}
