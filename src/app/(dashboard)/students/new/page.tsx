import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "@/components/students/student-form";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentSchoolId } from "@/features/portal/queries";

// Suggests the next admission number for the school's configured prefix —
// still editable on the form, never enforced.
async function suggestNextAdmissionNumber(
  supabase: Awaited<ReturnType<typeof createClient>>,
  schoolId: string | null,
): Promise<string> {
  const prefix = schoolId
    ? (
        await supabase
          .from("schools")
          .select("admission_number_prefix")
          .eq("id", schoolId)
          .single<{ admission_number_prefix: string }>()
      ).data?.admission_number_prefix ?? "STU-"
    : "STU-";

  const { data: codes } = await supabase
    .from("students")
    .select("student_code")
    .ilike("student_code", `${prefix}%`)
    .returns<{ student_code: string }[]>();

  const maxSeq = (codes ?? []).reduce((max, { student_code }) => {
    const suffix = student_code.slice(prefix.length);
    const n = Number(suffix);
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);

  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export default async function NewStudentPage() {
  const supabase = await createClient();
  const [{ data: classes }, schoolId] = await Promise.all([
    supabase.from("classes").select("id, name").order("name"),
    getCurrentSchoolId(),
  ]);
  const suggestedCode = await suggestNextAdmissionNumber(supabase, schoolId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Add Student"
        description="Register a new student and their guardian."
      />
      <StudentForm classes={classes ?? []} defaultValues={{ studentCode: suggestedCode }} />
    </div>
  );
}
