import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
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
import { ExamFormDialog } from "@/app/(dashboard)/examinations/exam-form-dialog";

export default async function TeacherExamsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: exams }, { data: classes }, { data: terms }] = await Promise.all([
    supabase
      .from("exams")
      .select("id, name, exam_date, class:class_id(name), term:term_id(name)")
      .is("deleted_at", null)
      .order("exam_date", { ascending: false, nullsFirst: false })
      .returns<
        {
          id: string;
          name: string;
          exam_date: string | null;
          class: { name: string } | null;
          term: { name: string } | null;
        }[]
      >(),
    supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
    supabase
      .from("terms")
      .select("id, name")
      .is("deleted_at", null)
      .order("starts_on", { ascending: false })
      .returns<{ id: string; name: string }[]>(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examinations"
        description="Create assessments and enter scores; results appear in student portals instantly."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link href="/teacher/exams/scores">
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.name}</TableCell>
                    <TableCell>{e.class?.name ?? "—"}</TableCell>
                    <TableCell>{e.term?.name ?? "—"}</TableCell>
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
