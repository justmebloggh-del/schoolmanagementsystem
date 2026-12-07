import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentTerm } from "@/features/portal/queries";
import { ScoreEntryForm } from "@/app/(dashboard)/examinations/scores/score-entry-form";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function TeacherScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; subjectId?: string; termId?: string }>;
}) {
  const { classId, subjectId, termId: termIdParam } = await searchParams;
  const supabase = await createClient();
  const currentTerm = await getCurrentTerm();
  const termId = termIdParam ?? currentTerm?.id ?? "";

  const [{ data: classes }, { data: subjects }, { data: terms }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
    supabase
      .from("subjects")
      .select("id, name")
      .order("name")
      .returns<{ id: string; name: string }[]>(),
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
    student_code: string;
    class_score_1: number | null;
    class_score_2: number | null;
    class_score_3: number | null;
    class_score_4: number | null;
    exam_score: number | null;
  }[] = [];

  if (classId && subjectId && termId) {
    const [{ data: classStudents }, { data: scores }] = await Promise.all([
      supabase
        .from("students")
        .select("id, first_name, last_name, student_code")
        .eq("class_id", classId)
        .eq("status", "active")
        .order("last_name")
        .returns<{ id: string; first_name: string; last_name: string; student_code: string }[]>(),
      supabase
        .from("subject_scores")
        .select("student_id, class_score_1, class_score_2, class_score_3, class_score_4, exam_score")
        .eq("term_id", termId)
        .eq("subject_id", subjectId)
        .returns<
          {
            student_id: string;
            class_score_1: number | null;
            class_score_2: number | null;
            class_score_3: number | null;
            class_score_4: number | null;
            exam_score: number | null;
          }[]
        >(),
    ]);

    const byStudent = new Map((scores ?? []).map((r) => [r.student_id, r]));
    students = (classStudents ?? []).map((s) => {
      const r = byStudent.get(s.id);
      return {
        ...s,
        class_score_1: r?.class_score_1 ?? null,
        class_score_2: r?.class_score_2 ?? null,
        class_score_3: r?.class_score_3 ?? null,
        class_score_4: r?.class_score_4 ?? null,
        exam_score: r?.exam_score ?? null,
      };
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enter scores"
        description="Class-work (50%) and exam (50%) scores per subject, per the GES SBA split."
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/teacher/exams/scores" className="flex flex-wrap items-end gap-3">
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
              <Label htmlFor="subjectId">Subject</Label>
              <select
                id="subjectId"
                name="subjectId"
                defaultValue={subjectId ?? ""}
                required
                className={SELECT_CLASS}
              >
                <option value="" disabled>
                  Select a subject
                </option>
                {(subjects ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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

      {classId && subjectId && termId ? (
        <Card>
          <CardContent className="pt-6">
            {students.length > 0 ? (
              <ScoreEntryForm termId={termId} classId={classId} subjectId={subjectId} students={students} />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No active students in this class yet.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a class, subject, and term above to enter scores.
        </p>
      )}
    </div>
  );
}
