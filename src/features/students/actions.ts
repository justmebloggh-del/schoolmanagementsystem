"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkStudentLimit } from "@/features/billing/limits";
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

// Classes with scoring/attendance history (or currently enrolled students)
// can't be deleted — old report cards and registers depend on the row.
// Rename instead.
export async function deleteClassAction(classId: string) {
  const supabase = await createClient();

  const [{ count: scoreCount }, { count: attendanceCount }, { count: termAttendanceCount }, { count: studentCount }] =
    await Promise.all([
      supabase.from("subject_scores").select("id", { count: "exact", head: true }).eq("class_id", classId),
      supabase.from("attendance_records").select("id", { count: "exact", head: true }).eq("class_id", classId),
      supabase
        .from("student_term_attendance")
        .select("id", { count: "exact", head: true })
        .eq("class_id", classId),
      supabase.from("students").select("id", { count: "exact", head: true }).eq("class_id", classId),
    ]);

  if ((scoreCount ?? 0) > 0 || (attendanceCount ?? 0) > 0 || (termAttendanceCount ?? 0) > 0) {
    throw new Error("Classes with recorded scores or attendance can't be deleted — rename it instead.");
  }
  if ((studentCount ?? 0) > 0) {
    throw new Error("Move or withdraw the students in this class before deleting it.");
  }

  const { error } = await supabase
    .from("classes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", classId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/classes");
}

// Swaps sort_order with the adjacent class in the current (sort_order, name)
// ordering — a lightweight reorder with no drag-and-drop dependency.
export async function reorderClassAction(classId: string, direction: "up" | "down") {
  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes")
    .select("id, sort_order")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<{ id: string; sort_order: number }[]>();

  if (!classes) return;

  const index = classes.findIndex((c) => c.id === classId);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= classes.length) return;

  const current = classes[index];
  const swapWith = classes[swapIndex];

  const [{ error: error1 }, { error: error2 }] = await Promise.all([
    supabase.from("classes").update({ sort_order: swapWith.sort_order }).eq("id", current.id),
    supabase.from("classes").update({ sort_order: current.sort_order }).eq("id", swapWith.id),
  ]);

  if (error1 || error2) {
    throw new Error(error1?.message ?? error2?.message ?? "Could not reorder classes");
  }

  revalidatePath("/classes");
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

  const limitCheck = await checkStudentLimit();
  if (limitCheck.error) {
    return { error: limitCheck.error };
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

export interface PaletteResult {
  kind: "student" | "staff" | "class";
  id: string;
  label: string;
  sub: string | null;
  href: string;
}

/** Cmd/Ctrl+K palette: students, staff and classes in one round trip. */
export async function searchEverythingAction(query: string): Promise<PaletteResult[]> {
  const q = query.trim().replace(/[%,()]/g, " ");
  if (q.length < 2) return [];
  const supabase = await createClient();
  const [students, staff, classes] = await Promise.all([
    supabase
      .from("students")
      .select("id, first_name, last_name, student_code, classes(name)")
      .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,student_code.ilike.%${q}%`)
      .limit(5)
      .returns<{ id: string; first_name: string; last_name: string; student_code: string; classes: { name: string } | null }[]>(),
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .ilike("full_name", `%${q}%`)
      .not("role", "in", "(student,parent,super_admin)")
      .limit(4)
      .returns<{ id: string; full_name: string | null; role: string }[]>(),
    supabase.from("classes").select("id, name, level").ilike("name", `%${q}%`).limit(3).returns<{ id: string; name: string; level: string | null }[]>(),
  ]);

  return [
    ...(students.data ?? []).map((s) => ({
      kind: "student" as const,
      id: s.id,
      label: `${s.first_name} ${s.last_name}`,
      sub: [s.student_code, s.classes?.name].filter(Boolean).join(" · "),
      href: `/students/${s.id}`,
    })),
    ...(staff.data ?? []).map((p) => ({
      kind: "staff" as const,
      id: p.id,
      label: p.full_name ?? "Unnamed",
      sub: p.role.replace(/_/g, " "),
      href: `/staff/${p.id}`,
    })),
    ...(classes.data ?? []).map((c) => ({
      kind: "class" as const,
      id: c.id,
      label: c.name,
      sub: c.level,
      href: "/classes",
    })),
  ];
}
