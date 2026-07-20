"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  gradeSubmissionSchema,
  leaveRequestSchema,
  staffReportSchema,
  submitAssignmentSchema,
} from "./validations";

export interface ActionState {
  error?: string;
}

export async function submitAssignmentAction(input: {
  assignmentId: string;
  content?: string;
  filePath?: string;
}): Promise<ActionState> {
  const parsed = submitAssignmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (!parsed.data.content?.trim() && !parsed.data.filePath) {
    return { error: "Write an answer or attach a file" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: student } = await supabase
    .from("students")
    .select("id")
    .eq("profile_id", user?.id ?? "")
    .single<{ id: string }>();

  if (!student) {
    return { error: "No student record linked to this account" };
  }

  // RLS blocks updates once graded, so a re-submit after grading fails here.
  const { error } = await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: parsed.data.assignmentId,
      student_id: student.id,
      content: parsed.data.content?.trim() || null,
      file_path: parsed.data.filePath || null,
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/student/assignments");
  return {};
}

export async function gradeSubmissionAction(input: {
  submissionId: string;
  grade: number;
  maxGrade: number;
  feedback?: string;
}): Promise<ActionState> {
  const parsed = gradeSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (parsed.data.grade > parsed.data.maxGrade) {
    return { error: "Grade cannot exceed the max grade" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("assignment_submissions")
    .update({
      grade: parsed.data.grade,
      max_grade: parsed.data.maxGrade,
      feedback: parsed.data.feedback?.trim() || null,
      graded_by: user?.id ?? null,
      graded_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.submissionId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/teacher/assignments");
  return {};
}

export async function requestLeaveAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = leaveRequestSchema.safeParse({
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { error } = await supabase.from("leave_requests").insert({
    requester_id: user.id,
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
    reason: parsed.data.reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/student/leave");
  revalidatePath("/teacher/leave");
  revalidatePath("/approvals");
  return {};
}

export async function reviewLeaveAction(
  requestId: string,
  status: "approved" | "rejected",
  note?: string,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("leave_requests")
    .update({
      status,
      reviewed_by: user?.id ?? null,
      reviewed_at: new Date().toISOString(),
      review_note: note?.trim() || null,
    })
    .eq("id", requestId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/approvals");
}

export async function submitStaffReportAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = staffReportSchema.safeParse({
    reportType: formData.get("reportType"),
    title: formData.get("title"),
    body: formData.get("body"),
    attachmentPath: formData.get("attachmentPath") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { error } = await supabase.from("staff_reports").insert({
    author_id: user.id,
    report_type: parsed.data.reportType,
    title: parsed.data.title,
    body: parsed.data.body,
    attachment_path: parsed.data.attachmentPath || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/teacher/reports");
  return {};
}
