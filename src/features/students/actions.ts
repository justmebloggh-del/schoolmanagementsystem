"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { classSchema, studentSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createClassAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = classSchema.safeParse({
    name: formData.get("name"),
    level: formData.get("level") || undefined,
    stream: formData.get("stream") || undefined,
    classTeacherId: formData.get("classTeacherId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("classes").insert({
    name: parsed.data.name,
    level: parsed.data.level || null,
    stream: parsed.data.stream || null,
    class_teacher_id: parsed.data.classTeacherId || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/classes");
  revalidatePath("/students/new");
  return {};
}

export async function updateClassAction(
  classId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = classSchema.safeParse({
    name: formData.get("name"),
    level: formData.get("level") || undefined,
    stream: formData.get("stream") || undefined,
    classTeacherId: formData.get("classTeacherId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("classes")
    .update({
      name: parsed.data.name,
      level: parsed.data.level || null,
      stream: parsed.data.stream || null,
      class_teacher_id: parsed.data.classTeacherId || null,
    })
    .eq("id", classId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/classes");
  revalidatePath(`/classes/${classId}`);
  return {};
}

export async function createStudentAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = studentSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    studentCode: formData.get("studentCode"),
    gender: formData.get("gender") || undefined,
    dateOfBirth: formData.get("dateOfBirth") || undefined,
    classId: formData.get("classId") || undefined,
    address: formData.get("address") || undefined,
    guardianName: formData.get("guardianName") || undefined,
    guardianRelationship: formData.get("guardianRelationship") || undefined,
    guardianPhone: formData.get("guardianPhone") || undefined,
    guardianEmail: formData.get("guardianEmail") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const {
    firstName,
    lastName,
    studentCode,
    gender,
    dateOfBirth,
    classId,
    address,
    guardianName,
    guardianRelationship,
    guardianPhone,
    guardianEmail,
  } = parsed.data;

  const supabase = await createClient();

  const { data: student, error: studentError } = await supabase
    .from("students")
    .insert({
      first_name: firstName,
      last_name: lastName,
      student_code: studentCode,
      gender,
      date_of_birth: dateOfBirth || null,
      class_id: classId || null,
      address: address || null,
    })
    .select("id")
    .single();

  if (studentError) {
    return { error: studentError.message };
  }

  if (guardianName) {
    const { data: guardian, error: guardianError } = await supabase
      .from("guardians")
      .insert({
        full_name: guardianName,
        relationship: guardianRelationship || null,
        phone: guardianPhone || null,
        email: guardianEmail || null,
      })
      .select("id")
      .single();

    if (guardianError) {
      return { error: guardianError.message };
    }

    const { error: linkError } = await supabase.from("student_guardians").insert({
      student_id: student.id,
      guardian_id: guardian.id,
      is_primary: true,
    });

    if (linkError) {
      return { error: linkError.message };
    }
  }

  revalidatePath("/students");
  revalidatePath("/dashboard");
  redirect(`/students/${student.id}`);
}

export async function updateStudentAction(
  studentId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = studentSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    studentCode: formData.get("studentCode"),
    gender: formData.get("gender") || undefined,
    dateOfBirth: formData.get("dateOfBirth") || undefined,
    classId: formData.get("classId") || undefined,
    address: formData.get("address") || undefined,
    guardianName: formData.get("guardianName") || undefined,
    guardianRelationship: formData.get("guardianRelationship") || undefined,
    guardianPhone: formData.get("guardianPhone") || undefined,
    guardianEmail: formData.get("guardianEmail") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const {
    firstName,
    lastName,
    studentCode,
    gender,
    dateOfBirth,
    classId,
    address,
    guardianName,
    guardianRelationship,
    guardianPhone,
    guardianEmail,
  } = parsed.data;

  const supabase = await createClient();

  const { error: studentError } = await supabase
    .from("students")
    .update({
      first_name: firstName,
      last_name: lastName,
      student_code: studentCode,
      gender,
      date_of_birth: dateOfBirth || null,
      class_id: classId || null,
      address: address || null,
    })
    .eq("id", studentId);

  if (studentError) {
    return { error: studentError.message };
  }

  if (guardianName) {
    const { data: existingLink } = await supabase
      .from("student_guardians")
      .select("guardian_id")
      .eq("student_id", studentId)
      .eq("is_primary", true)
      .maybeSingle();

    const guardianFields = {
      full_name: guardianName,
      relationship: guardianRelationship || null,
      phone: guardianPhone || null,
      email: guardianEmail || null,
    };

    if (existingLink) {
      const { error: guardianError } = await supabase
        .from("guardians")
        .update(guardianFields)
        .eq("id", existingLink.guardian_id);

      if (guardianError) {
        return { error: guardianError.message };
      }
    } else {
      const { data: guardian, error: guardianError } = await supabase
        .from("guardians")
        .insert(guardianFields)
        .select("id")
        .single();

      if (guardianError) {
        return { error: guardianError.message };
      }

      const { error: linkError } = await supabase.from("student_guardians").insert({
        student_id: studentId,
        guardian_id: guardian.id,
        is_primary: true,
      });

      if (linkError) {
        return { error: linkError.message };
      }
    }
  }

  revalidatePath("/students");
  revalidatePath(`/students/${studentId}`);
  redirect(`/students/${studentId}`);
}

export interface SearchResult {
  id: string;
  firstName: string;
  lastName: string;
  studentCode: string;
  className: string | null;
}

export async function searchStudentsAction(query: string): Promise<SearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("students")
    .select("id, first_name, last_name, student_code, classes(name)")
    .or(
      `first_name.ilike.%${trimmed}%,last_name.ilike.%${trimmed}%,student_code.ilike.%${trimmed}%`,
    )
    .limit(6)
    .returns<
      { id: string; first_name: string; last_name: string; student_code: string; classes: { name: string } | null }[]
    >();

  return (data ?? []).map((s) => ({
    id: s.id,
    firstName: s.first_name,
    lastName: s.last_name,
    studentCode: s.student_code,
    className: s.classes?.name ?? null,
  }));
}

export async function withdrawStudentAction(studentId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("students")
    .update({ status: "withdrawn" })
    .eq("id", studentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/students");
  revalidatePath(`/students/${studentId}`);
}
