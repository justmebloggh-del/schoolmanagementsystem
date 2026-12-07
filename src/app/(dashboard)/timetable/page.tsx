import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { TimetableGrid } from "./timetable-grid";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function TimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string }>;
}) {
  const { classId } = await searchParams;
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<{ id: string; name: string }[]>();

  let subjects: { id: string; name: string; teacher: { full_name: string } | null }[] = [];
  let slots: { day_of_week: number; period_number: number; subject_id: string | null }[] = [];

  if (classId) {
    const [{ data: subjectsData }, { data: slotsData }] = await Promise.all([
      supabase
        .from("subjects")
        .select("id, name, teacher:teacher_id(full_name)")
        .is("deleted_at", null)
        .order("name")
        .returns<{ id: string; name: string; teacher: { full_name: string } | null }[]>(),
      supabase
        .from("timetable_slots")
        .select("day_of_week, period_number, subject_id")
        .eq("class_id", classId)
        .returns<{ day_of_week: number; period_number: number; subject_id: string | null }[]>(),
    ]);
    subjects = subjectsData ?? [];
    slots = slotsData ?? [];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        description="Build each class's weekly schedule — the subject teacher is filled in automatically."
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/timetable" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="classId">Class</Label>
              <select id="classId" name="classId" defaultValue={classId ?? ""} required className={SELECT_CLASS}>
                <option value="" disabled>
                  Select a class
                </option>
                {(classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      {classId ? (
        <TimetableGrid classId={classId} subjects={subjects} slots={slots} editable />
      ) : (
        <p className="text-sm text-muted-foreground">Choose a class above to build its timetable.</p>
      )}
    </div>
  );
}
