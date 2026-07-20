import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentStudent } from "@/features/portal/queries";
import type { ExamType } from "@/types/database";
import { PrintButton } from "./print-button";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

interface ResultRow {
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
}

export default async function StudentResultsPage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const supabase = await createClient();
  const { data: results } = await supabase
    .from("exam_results")
    .select(
      "score, max_score, remarks, exam:exam_id(id, name, exam_type, term, exam_date), subject:subject_id(name)",
    )
    .eq("student_id", student.id)
    .returns<ResultRow[]>();

  const groups = new Map<
    string,
    { name: string; type: ExamType; term: string | null; rows: ResultRow[] }
  >();
  for (const r of results ?? []) {
    if (!r.exam) continue;
    let g = groups.get(r.exam.id);
    if (!g) {
      g = { name: r.exam.name, type: r.exam.exam_type, term: r.exam.term, rows: [] };
      groups.set(r.exam.id, g);
    }
    g.rows.push(r);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Results"
        description={`${student.first_name} ${student.last_name} · ${student.class?.name ?? ""}`}
        actions={<PrintButton />}
      />

      {groups.size > 0 ? (
        [...groups.entries()].map(([examId, group]) => {
          const total = group.rows.reduce((s, r) => s + r.score, 0);
          const max = group.rows.reduce((s, r) => s + r.max_score, 0);
          return (
            <Card key={examId}>
              <CardHeader>
                <CardTitle>
                  {group.name} · {TYPE_LABEL[group.type]}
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
                    {group.rows.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{r.subject?.name ?? "—"}</TableCell>
                        <TableCell>{r.score}</TableCell>
                        <TableCell>{r.max_score}</TableCell>
                        <TableCell>
                          {r.max_score > 0 ? `${Math.round((r.score / r.max_score) * 100)}%` : "—"}
                        </TableCell>
                        <TableCell>{r.remarks ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell className="font-semibold">Overall</TableCell>
                      <TableCell className="font-semibold">{total}</TableCell>
                      <TableCell className="font-semibold">{max}</TableCell>
                      <TableCell className="font-semibold">
                        {max > 0 ? `${Math.round((total / max) * 100)}%` : "—"}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">
              No results recorded yet.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
