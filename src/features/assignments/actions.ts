"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assignmentSchema } from "./validations";

export interface ActionState {
  error?: string;
}

function parseAssignmentForm(formData: FormData) {
  return assignmentSchema.safeParse({
    title: formData.get("title"),
    classId: formData.get("classId"),
    subjectId: formData.get("subjectId") || undefined,
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
    attachmentPath: formData.get("attachmentPath") || undefined,
  });
}

export async function createAssignmentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseAssignmentForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("assignments").insert({
    title: parsed.data.title,
    class_id: parsed.data.classId,
    subject_id: parsed.data.subjectId || null,
    description: parsed.data.description || null,
    due_date: parsed.data.dueDate || null,
    attachment_path: parsed.data.attachmentPath || null,
    created_by: user?.id ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/assignments");
  return {};
}

export async function updateAssignmentAction(
  assignmentId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseAssignmentForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  // Attachment only changes when a new file was uploaded — an empty field
  // keeps the existing one.
  const { error } = await supabase
    .from("assignments")
    .update({
      title: parsed.data.title,
      class_id: parsed.data.classId,
      subject_id: parsed.data.subjectId || null,
      description: parsed.data.description || null,
      due_date: parsed.data.dueDate || null,
      ...(parsed.data.attachmentPath
        ? { attachment_path: parsed.data.attachmentPath }
        : {}),
    })
    .eq("id", assignmentId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/assignments");
  return {};
}

export async function deleteAssignmentAction(assignmentId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("assignments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", assignmentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/assignments");
}
