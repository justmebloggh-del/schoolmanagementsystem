import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "@/components/students/student-form";
import { PageHeader } from "@/components/dashboard/page-header";

interface StudentForEdit {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  gender: "male" | "female" | null;
  date_of_birth: string | null;
  class_id: string | null;
  address: string | null;
  student_guardians: {
    is_primary: boolean;
    guardians: {
      full_name: string;
      relationship: string | null;
      phone: string | null;
      email: string | null;
    } | null;
  }[];
}

export default async function EditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: student }, { data: classes }] = await Promise.all([
    supabase
      .from("students")
      .select(
        `id, first_name, last_name, student_code, gender, date_of_birth, class_id, address,
         student_guardians(is_primary, guardians(full_name, relationship, phone, email))`,
      )
      .eq("id", id)
      .single<StudentForEdit>(),
    supabase.from("classes").select("id, name").order("name"),
  ]);

  if (!student) {
    notFound();
  }

  const guardian = student.student_guardians.find((g) => g.is_primary)?.guardians;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={`Edit ${student.first_name} ${student.last_name}`}
        description="Update student and guardian information."
      />
      <StudentForm
        classes={classes ?? []}
        studentId={student.id}
        defaultValues={{
          firstName: student.first_name,
          lastName: student.last_name,
          studentCode: student.student_code,
          gender: student.gender ?? undefined,
          dateOfBirth: student.date_of_birth ?? "",
          classId: student.class_id ?? "",
          address: student.address ?? "",
          guardianName: guardian?.full_name ?? "",
          guardianRelationship: guardian?.relationship ?? "",
          guardianPhone: guardian?.phone ?? "",
          guardianEmail: guardian?.email ?? "",
        }}
      />
    </div>
  );
}
