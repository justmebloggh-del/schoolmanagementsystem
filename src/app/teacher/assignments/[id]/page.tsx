import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { FileDownloadButton } from "@/components/files/file-buttons";
import { DownloadSubmissionButton, GradeDialog } from "./grade-ui";

interface SubmissionRow {
  id: string;
  content: string | null;
  file_path: string | null;
  submitted_at: string;
  grade: number | null;
  max_grade: number | null;
  feedback: string | null;
  graded_at: string | null;
  student: { first_name: string; last_name: string; student_code: string } | null;
}

export default async function AssignmentReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: assignment }, { data: submissions }, { data: classStudents }] =
    await Promise.all([
      supabase
        .from("assignments")
        .select(
          "id, title, due_date, attachment_path, class_id, class:class_id(name), subject:subject_id(name)",
        )
        .eq("id", id)
        .is("deleted_at", null)
        .single<{
          id: string;
          title: string;
          due_date: string | null;
          attachment_path: string | null;
          class_id: string;
          class: { name: string } | null;
          subject: { name: string } | null;
        }>(),
      supabase
        .from("assignment_submissions")
        .select(
          "id, content, file_path, submitted_at, grade, max_grade, feedback, graded_at, student:student_id(first_name, last_name, student_code)",
        )
        .eq("assignment_id", id)
        .order("submitted_at")
        .returns<SubmissionRow[]>(),
      supabase
        .from("students")
        .select("id")
        .eq("status", "active")
        .returns<{ id: string }[]>(),
    ]);

  if (!assignment) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={assignment.title}
        description={[
          assignment.class?.name,
          assignment.subject?.name,
          assignment.due_date ? `Due ${assignment.due_date}` : null,
          `${submissions?.length ?? 0} submitted`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          assignment.attachment_path ? (
            <FileDownloadButton
              filePath={assignment.attachment_path}
              label="Assignment attachment"
            />
          ) : undefined
        }
      />

      {submissions && submissions.length > 0 ? (
        <div className="space-y-4">
          {submissions.map((s) => (
            <Card key={s.id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {s.student
                        ? `${s.student.first_name} ${s.student.last_name}`
                        : "Unknown student"}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {s.student?.student_code}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Submitted {new Date(s.submitted_at).toLocaleString()}
                    </p>
                  </div>
                  {s.graded_at ? (
                    <Badge>
                      {s.grade}/{s.max_grade}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Needs grading</Badge>
                  )}
                </div>
                {s.content ? (
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm whitespace-pre-wrap">
                    {s.content}
                  </div>
                ) : null}
                {s.feedback ? (
                  <p className="text-sm">
                    <span className="text-muted-foreground">Your feedback: </span>
                    {s.feedback}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {s.file_path ? <DownloadSubmissionButton filePath={s.file_path} /> : null}
                  <GradeDialog
                    submissionId={s.id}
                    studentName={
                      s.student ? `${s.student.first_name} ${s.student.last_name}` : "student"
                    }
                    defaultGrade={s.grade}
                    defaultMaxGrade={s.max_grade ?? 100}
                    defaultFeedback={s.feedback}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing submitted yet ({classStudents?.length ?? 0} active students in school).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
