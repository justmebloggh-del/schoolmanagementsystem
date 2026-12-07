import Link from "next/link";
import { ClipboardList, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
import { ExamFormDialog } from "./exam-form-dialog";

export default async function ExaminationsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: exams }, { data: classes }, { data: terms }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, name, exam_date, class_id, term_id, class:class_id(name), term:term_id(name)")
      .is("deleted_at", null)
      .order("exam_date", { ascending: false, nullsFirst: false })
      .returns<
        {
          id: string;
          name: string;
          exam_date: string | null;
          class_id: string;
          term_id: string | null;
          class: { name: string } | null;
          term: { name: string } | null;
        }[]
      >(),
    supabase
      .from("classes")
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Examinations"
        description="Schedule exams and attach materials. Enter GES scores from Scores."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link href="/examinations/scores">
                  <ClipboardList className="h-4 w-4" /> Enter scores
                </Link>
              }
            />
            <ExamFormDialog
              classes={classes ?? []}
              terms={terms ?? []}
              schoolId={schoolId}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" /> New Exam
                </Button>
              }
            />
          </div>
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
                  <TableHead>Term</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell className="font-medium">{exam.name}</TableCell>
                    <TableCell>{exam.class?.name ?? "—"}</TableCell>
                    <TableCell>{exam.term?.name ?? "—"}</TableCell>
                    <TableCell>{exam.exam_date ?? "—"}</TableCell>
                    <TableCell>
                      <ExamFormDialog
                        examId={exam.id}
                        classes={classes ?? []}
                        terms={terms ?? []}
                        schoolId={schoolId}
                        defaultValues={{
                          name: exam.name,
                          classId: exam.class_id,
                          termId: exam.term_id,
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
              No exams scheduled yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
