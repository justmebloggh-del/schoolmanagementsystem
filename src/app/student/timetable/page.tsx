import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentStudent } from "@/features/portal/queries";
import { TimetableGrid } from "@/app/(dashboard)/timetable/timetable-grid";

export default async function StudentTimetablePage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  if (!student.class_id) {
    return (
      <div className="space-y-6">
        <PageHeader title="Timetable" />
        <p className="text-sm text-muted-foreground">You&apos;re not assigned to a class yet.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data: subjects }, { data: slots }] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, teacher:teacher_id(full_name)")
      .is("deleted_at", null)
      .order("name")
      .returns<{ id: string; name: string; teacher: { full_name: string } | null }[]>(),
    supabase
      .from("timetable_slots")
      .select("day_of_week, period_number, subject_id")
      .eq("class_id", student.class_id)
      .returns<{ day_of_week: number; period_number: number; subject_id: string | null }[]>(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Timetable" description={student.class?.name ?? ""} />
      <TimetableGrid classId={student.class_id} subjects={subjects ?? []} slots={slots ?? []} />
    </div>
  );
}
