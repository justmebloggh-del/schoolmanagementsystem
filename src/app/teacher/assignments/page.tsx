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
import { AssignmentFormDialog } from "@/app/(dashboard)/assignments/assignment-form-dialog";

export default async function TeacherAssignmentsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: assignments }, { data: classes }, { data: subjects }, { data: submissions }] =
    await Promise.all([
      supabase
        .from("assignments")
        .select("id, title, due_date, class:class_id(name), subject:subject_id(name)")
        .is("deleted_at", null)
        .order("due_date", { ascending: true, nullsFirst: false })
        .returns<
          {
            id: string;
            title: string;
            due_date: string | null;
            class: { name: string } | null;
            subject: { name: string } | null;
          }[]
        >(),
      supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
      supabase.from("subjects").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
      supabase
        .from("assignment_submissions")
        .select("assignment_id, graded_at")
        .returns<{ assignment_id: string; graded_at: string | null }[]>(),
    ]);

  const counts = new Map<string, { total: number; ungraded: number }>();
  for (const s of submissions ?? []) {
    const c = counts.get(s.assignment_id) ?? { total: 0, ungraded: 0 };
    c.total += 1;
    if (!s.graded_at) c.ungraded += 1;
    counts.set(s.assignment_id, c);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Publish work, then review and grade what students submit."
        actions={
          <AssignmentFormDialog
            classes={classes ?? []}
            subjects={subjects ?? []}
            schoolId={schoolId}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New Assignment
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {assignments && assignments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Submissions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((a) => {
                  const c = counts.get(a.id);
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">
                        <Link href={`/teacher/assignments/${a.id}`} className="hover:underline">
                          {a.title}
                        </Link>
                      </TableCell>
                      <TableCell>{a.class?.name ?? "—"}</TableCell>
                      <TableCell>{a.subject?.name ?? "—"}</TableCell>
                      <TableCell>{a.due_date ?? "—"}</TableCell>
                      <TableCell>
                        {c ? (
                          <span className="flex items-center gap-2">
                            {c.total}
                            {c.ungraded > 0 ? (
                              <Badge variant="secondary">{c.ungraded} to grade</Badge>
                            ) : null}
                          </span>
                        ) : (
                          "0"
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No assignments yet. Publish one to your class.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
