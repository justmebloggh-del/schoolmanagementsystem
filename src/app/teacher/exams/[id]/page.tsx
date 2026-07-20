import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { FileDownloadButton } from "@/components/files/file-buttons";
import { ResultsForm } from "@/app/(dashboard)/examinations/[id]/results-form";
import type { ExamType } from "@/types/database";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

export default async function TeacherExamDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const [{ id }, { subjectId }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();

  const [{ data: exam }, { data: subjects }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, name, exam_type, term, exam_date, attachment_path, class_id, class:class_id(name)")
      .eq("id", id)
      .is("deleted_at", null)
      .single<{
        id: string;
        name: string;
        exam_type: ExamType;
        term: string | null;
        exam_date: string | null;
        attachment_path: string | null;
        class_id: string;
        class: { name: string } | null;
      }>(),
    supabase.from("subjects").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
  ]);

  if (!exam) {
    notFound();
  }

  let students: {
    id: string;
    first_name: string;
    last_name: string;
    student_code: string;
    score: number | null;
    remarks: string | null;
  }[] = [];
  let maxScore = 100;

  if (subjectId) {
    const [{ data: classStudents }, { data: results }] = await Promise.all([
      supabase
        .from("students")
        .select("id, first_name, last_name, student_code")
        .eq("class_id", exam.class_id)
        .eq("status", "active")
        .order("last_name")
        .returns<
          { id: string; first_name: string; last_name: string; student_code: string }[]
        >(),
      supabase
        .from("exam_results")
        .select("student_id, score, max_score, remarks")
        .eq("exam_id", exam.id)
        .eq("subject_id", subjectId)
        .returns<
          { student_id: string; score: number; max_score: number; remarks: string | null }[]
        >(),
    ]);

    const byStudent = new Map((results ?? []).map((r) => [r.student_id, r]));
    maxScore = results?.[0]?.max_score ?? 100;
    students = (classStudents ?? []).map((s) => {
      const r = byStudent.get(s.id);
      return { ...s, score: r?.score ?? null, remarks: r?.remarks ?? null };
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={exam.name}
        description={[exam.class?.name, TYPE_LABEL[exam.exam_type], exam.term, exam.exam_date]
          .filter(Boolean)
          .join(" · ")}
        actions={
          exam.attachment_path ? (
            <FileDownloadButton filePath={exam.attachment_path} label="Exam attachment" />
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6">
          <form action={`/teacher/exams/${exam.id}`} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="subjectId">Subject</Label>
              <select
                id="subjectId"
                name="subjectId"
                defaultValue={subjectId ?? ""}
                required
                className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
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
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      {subjectId ? (
        <Card>
          <CardContent className="pt-6">
            {students.length > 0 ? (
              <ResultsForm
                examId={exam.id}
                subjectId={subjectId}
                initialMaxScore={maxScore}
                students={students}
              />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No active students in this class.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">Choose a subject above to enter results.</p>
      )}
    </div>
  );
}
