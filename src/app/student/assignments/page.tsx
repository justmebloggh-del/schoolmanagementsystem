import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { FileDownloadButton } from "@/components/files/file-buttons";
import { getCurrentStudent } from "@/features/portal/queries";
import { SubmitAssignmentDialog } from "./submit-dialog";

interface AssignmentRow {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  attachment_path: string | null;
  subject: { name: string } | null;
}

interface SubmissionRow {
  assignment_id: string;
  submitted_at: string;
  grade: number | null;
  max_grade: number | null;
  feedback: string | null;
  graded_at: string | null;
}

export default async function StudentAssignmentsPage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const [{ data: assignments }, { data: submissions }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, description, due_date, attachment_path, subject:subject_id(name)")
      .is("deleted_at", null)
      .order("due_date", { ascending: true, nullsFirst: false })
      .returns<AssignmentRow[]>(),
    supabase
      .from("assignment_submissions")
      .select("assignment_id, submitted_at, grade, max_grade, feedback, graded_at")
      .eq("student_id", student.id)
      .returns<SubmissionRow[]>(),
  ]);

  const submissionByAssignment = new Map(
    (submissions ?? []).map((s) => [s.assignment_id, s]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description={`Work assigned to ${student.class?.name ?? "your class"}.`}
      />

      {assignments && assignments.length > 0 ? (
        <div className="space-y-4">
          {assignments.map((a) => {
            const sub = submissionByAssignment.get(a.id);
            return (
              <Card key={a.id}>
                <CardContent className="space-y-3 pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {a.title}
                        {a.subject ? (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            · {a.subject.name}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Due: {a.due_date ?? "no deadline"}
                      </p>
                    </div>
                    {sub?.graded_at ? (
                      <Badge>
                        Graded: {sub.grade}/{sub.max_grade}
                      </Badge>
                    ) : sub ? (
                      <Badge variant="secondary">Submitted</Badge>
                    ) : (
                      <Badge variant="outline">Not submitted</Badge>
                    )}
                  </div>
                  {a.description ? (
                    <p className="text-sm whitespace-pre-wrap">{a.description}</p>
                  ) : null}
                  {a.attachment_path ? (
                    <FileDownloadButton filePath={a.attachment_path} label="Download worksheet" />
                  ) : null}
                  {sub?.feedback ? (
                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Teacher feedback
                      </p>
                      <p className="mt-1 whitespace-pre-wrap">{sub.feedback}</p>
                    </div>
                  ) : null}
                  {!sub?.graded_at ? (
                    <SubmitAssignmentDialog
                      assignmentId={a.id}
                      assignmentTitle={a.title}
                      schoolId={student.school_id}
                      studentId={student.id}
                      resubmit={Boolean(sub)}
                    />
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">
              No assignments for your class yet.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
