import Link from "next/link";
import { Plus } from "lucide-react";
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
import { ExamFormDialog } from "@/app/(dashboard)/examinations/exam-form-dialog";
import type { ExamType } from "@/types/database";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

export default async function TeacherExamsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: exams }, { data: classes }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, name, exam_type, term, exam_date, class:class_id(name)")
      .is("deleted_at", null)
      .order("exam_date", { ascending: false, nullsFirst: false })
      .returns<
        {
          id: string;
          name: string;
          exam_type: ExamType;
          term: string | null;
          exam_date: string | null;
          class: { name: string } | null;
        }[]
      >(),
    supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examinations"
        description="Create assessments and enter scores; results appear in student portals instantly."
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
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">
                      <Link href={`/teacher/exams/${e.id}`} className="hover:underline">
                        {e.name}
                      </Link>
                    </TableCell>
                    <TableCell>{e.class?.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{TYPE_LABEL[e.exam_type]}</Badge>
                    </TableCell>
                    <TableCell>{e.exam_date ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No exams yet. Create one to start entering scores.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
