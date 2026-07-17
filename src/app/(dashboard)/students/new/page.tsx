import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "@/components/students/student-form";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function NewStudentPage() {
  const supabase = await createClient();
  const { data: classes } = await supabase.from("classes").select("id, name").order("name");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Add Student"
        description="Register a new student and their guardian."
      />
      <StudentForm classes={classes ?? []} />
    </div>
  );
}
