"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface ActionState {
  error?: string;
}

const materialSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  classId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  filePath: z.string().min(1, "File is required").max(300),
});

export async function createMaterialAction(input: {
  title: string;
  classId?: string;
  subjectId?: string;
  filePath: string;
}): Promise<ActionState> {
  const parsed = materialSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("class_materials").insert({
    title: parsed.data.title,
    class_id: parsed.data.classId || null,
    subject_id: parsed.data.subjectId || null,
    file_path: parsed.data.filePath,
    uploaded_by: user?.id ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/teacher/classes");
  revalidatePath("/student/materials");
  return {};
}

export async function deleteMaterialAction(materialId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("class_materials")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", materialId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/teacher/classes");
  revalidatePath("/student/materials");
}
