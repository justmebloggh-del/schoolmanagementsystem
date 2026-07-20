import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentSchoolId } from "@/features/portal/queries";
import type { ExamType } from "@/types/database";
import { ExamFormDialog } from "./exam-form-dialog";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

export default async function ExaminationsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: exams }, { data: classes }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, name, exam_type, term, exam_date, class_id, class:class_id(name)")
      .is("deleted_at", null)
      .order("exam_date", { ascending: false, nullsFirst: false })
      .returns<
        {
          id: string;
          name: string;
          exam_type: ExamType;
          term: string | null;
          exam_date: string | null;
          class_id: string;
          class: { name: string } | null;
        }[]
      >(),
    supabase
      .from("classes")
      .select("id, name")
      .order("name")
      .returns<{ id: string; name: string }[]>(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Examinations"
        description="Schedule exams and record results per class."
        actions={
          <ExamFormDialog
            classes={classes ?? []}
            schoolId={schoolId}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New Exam
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {exams && exams.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell className="font-medium">
                      <Link href={`/examinations/${exam.id}`} className="hover:underline">
                        {exam.name}
                      </Link>
                    </TableCell>
                    <TableCell>{exam.class?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{TYPE_LABEL[exam.exam_type]}</Badge>
                    </TableCell>
                    <TableCell>{exam.term ?? "—"}</TableCell>
                    <TableCell>{exam.exam_date ?? "—"}</TableCell>
                    <TableCell>
                      <ExamFormDialog
                        examId={exam.id}
                        classes={classes ?? []}
                        schoolId={schoolId}
                        defaultValues={{
                          name: exam.name,
                          classId: exam.class_id,
                          examType: exam.exam_type,
                          term: exam.term,
                          examDate: exam.exam_date,
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No exams yet. Create one to start recording results.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
