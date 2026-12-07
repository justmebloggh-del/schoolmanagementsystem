import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentTerm } from "@/features/portal/queries";
import { ClassRemarksForm } from "./class-remarks-form";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function ClassRemarksPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; termId?: string }>;
}) {
  const { classId, termId: termIdParam } = await searchParams;
  const supabase = await createClient();
  const currentTerm = await getCurrentTerm();
  const termId = termIdParam ?? currentTerm?.id ?? "";

  const [{ data: classes }, { data: terms }] = await Promise.all([
    supabase.from("classes").select("id, name").is("deleted_at", null).order("name").returns<
      { id: string; name: string }[]
    >(),
    supabase
      .from("terms")
      .select("id, name")
      .is("deleted_at", null)
      .order("starts_on", { ascending: false })
      .returns<{ id: string; name: string }[]>(),
  ]);

  let students: {
    id: string;
    first_name: string;
    last_name: string;
    conduct: string | null;
    class_teacher_remark: string | null;
    head_remark: string | null;
  }[] = [];

  if (classId && termId) {
    const [{ data: classStudents }, { data: remarks }] = await Promise.all([
      supabase
        .from("students")
        .select("id, first_name, last_name")
        .eq("class_id", classId)
        .eq("status", "active")
        .order("last_name")
        .returns<{ id: string; first_name: string; last_name: string }[]>(),
      supabase
        .from("report_card_remarks")
        .select("student_id, conduct, class_teacher_remark, head_remark")
        .eq("term_id", termId)
        .returns<
          { student_id: string; conduct: string | null; class_teacher_remark: string | null; head_remark: string | null }[]
        >(),
    ]);

    const byStudent = new Map((remarks ?? []).map((r) => [r.student_id, r]));
    students = (classStudents ?? []).map((s) => {
      const r = byStudent.get(s.id);
      return {
        ...s,
        conduct: r?.conduct ?? null,
        class_teacher_remark: r?.class_teacher_remark ?? null,
        head_remark: r?.head_remark ?? null,
      };
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Remarks & conduct"
        description="Anything left blank falls back to an automatic remark based on the pupil's average."
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/report-cards/remarks" className="flex flex-wrap items-end gap-3">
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
            <div className="space-y-1.5">
              <Label htmlFor="termId">Term</Label>
              <select id="termId" name="termId" defaultValue={termId} required className={SELECT_CLASS}>
                <option value="" disabled>
                  Select a term
                </option>
                {(terms ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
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

      {classId && termId ? (
        students.length > 0 ? (
          <ClassRemarksForm termId={termId} students={students} />
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No active students in this class yet.
          </p>
        )
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a class and term above to enter remarks for the whole class.
        </p>
      )}
    </div>
  );
}
