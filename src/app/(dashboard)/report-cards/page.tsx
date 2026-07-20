import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import type { ExamType } from "@/types/database";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function ReportCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; studentId?: string }>;
}) {
  const { classId, studentId } = await searchParams;
  const supabase = await createClient();

  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .order("name")
    .returns<{ id: string; name: string }[]>();

  let students: { id: string; first_name: string; last_name: string }[] = [];
  if (classId) {
    const { data } = await supabase
      .from("students")
      .select("id, first_name, last_name")
      .eq("class_id", classId)
      .eq("status", "active")
      .order("last_name");
    students = data ?? [];
  }

  const student = students.find((s) => s.id === studentId);

  let examGroups: {
    examId: string;
    examName: string;
    examType: ExamType;
    term: string | null;
    rows: { subject: string; score: number; maxScore: number; remarks: string | null }[];
  }[] = [];

  if (studentId) {
    const { data: results } = await supabase
      .from("exam_results")
      .select(
        "score, max_score, remarks, exam:exam_id(id, name, exam_type, term, exam_date), subject:subject_id(name)",
      )
      .eq("student_id", studentId)
      .returns<
        {
          score: number;
          max_score: number;
          remarks: string | null;
          exam: {
            id: string;
            name: string;
            exam_type: ExamType;
            term: string | null;
            exam_date: string | null;
          } | null;
          subject: { name: string } | null;
        }[]
      >();

    const groups = new Map<string, (typeof examGroups)[number]>();
    for (const r of results ?? []) {
      if (!r.exam) continue;
      let group = groups.get(r.exam.id);
      if (!group) {
        group = {
          examId: r.exam.id,
          examName: r.exam.name,
          examType: r.exam.exam_type,
          term: r.exam.term,
          rows: [],
        };
        groups.set(r.exam.id, group);
      }
      group.rows.push({
        subject: r.subject?.name ?? "—",
        score: r.score,
        maxScore: r.max_score,
        remarks: r.remarks,
      });
    }
    examGroups = [...groups.values()];
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Report Cards"
        description="Per-student results across every exam, drawn from the Examinations module."
      />

      <Card>
        <CardContent className="pt-6">
          <form action="/report-cards" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="classId">Class</Label>
              <select
                id="classId"
                name="classId"
                defaultValue={classId ?? ""}
                required
                className={SELECT_CLASS}
              >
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
            {classId ? (
              <div className="space-y-1.5">
                <Label htmlFor="studentId">Student</Label>
                <select
                  id="studentId"
                  name="studentId"
                  defaultValue={studentId ?? ""}
                  className={SELECT_CLASS}
                >
                  <option value="">All — pick a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <Button type="submit" variant="outline">
              View
            </Button>
          </form>
        </CardContent>
      </Card>

      {student && examGroups.length > 0 ? (
        examGroups.map((group) => {
          const total = group.rows.reduce((sum, r) => sum + r.score, 0);
          const totalMax = group.rows.reduce((sum, r) => sum + r.maxScore, 0);
          const pct = totalMax > 0 ? Math.round((total / totalMax) * 100) : 0;
          return (
            <Card key={group.examId}>
              <CardHeader>
                <CardTitle>
                  {group.examName} · {TYPE_LABEL[group.examType]}
                  {group.term ? ` · ${group.term}` : ""}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Out of</TableHead>
                      <TableHead>%</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.rows.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{row.subject}</TableCell>
                        <TableCell>{row.score}</TableCell>
                        <TableCell>{row.maxScore}</TableCell>
                        <TableCell>
                          {row.maxScore > 0
                            ? `${Math.round((row.score / row.maxScore) * 100)}%`
                            : "—"}
                        </TableCell>
                        <TableCell>{row.remarks ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell className="font-semibold">Overall</TableCell>
                      <TableCell className="font-semibold">{total}</TableCell>
                      <TableCell className="font-semibold">{totalMax}</TableCell>
                      <TableCell className="font-semibold">{pct}%</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })
      ) : student ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No exam results recorded for {student.first_name} {student.last_name} yet.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a class and student above to view their report card.
        </p>
      )}
    </div>
  );
}
