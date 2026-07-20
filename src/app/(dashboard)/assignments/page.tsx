import { Pencil, Plus } from "lucide-react";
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
import { AssignmentFormDialog } from "./assignment-form-dialog";

export default async function AssignmentsPage() {
  const supabase = await createClient();
  const schoolId = (await getCurrentSchoolId()) ?? "";
  const [{ data: assignments }, { data: classes }, { data: subjects }] =
    await Promise.all([
      supabase
        .from("assignments")
        .select(
          "id, title, description, due_date, class_id, subject_id, class:class_id(name), subject:subject_id(name)",
        )
        .is("deleted_at", null)
        .order("due_date", { ascending: true, nullsFirst: false })
        .returns<
          {
            id: string;
            title: string;
            description: string | null;
            due_date: string | null;
            class_id: string;
            subject_id: string | null;
            class: { name: string } | null;
            subject: { name: string } | null;
          }[]
        >(),
      supabase
        .from("classes")
        .select("id, name")
        .order("name")
        .returns<{ id: string; name: string }[]>(),
      supabase
        .from("subjects")
        .select("id, name")
        .order("name")
        .returns<{ id: string; name: string }[]>(),
    ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Assignments"
        description="Homework and coursework handed to each class."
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
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.title}</TableCell>
                    <TableCell>{a.class?.name ?? "—"}</TableCell>
                    <TableCell>{a.subject?.name ?? "—"}</TableCell>
                    <TableCell>{a.due_date ?? "—"}</TableCell>
                    <TableCell>
                      <AssignmentFormDialog
                        assignmentId={a.id}
                        classes={classes ?? []}
                        subjects={subjects ?? []}
                        schoolId={schoolId}
                        defaultValues={{
                          title: a.title,
                          classId: a.class_id,
                          subjectId: a.subject_id,
                          description: a.description,
                          dueDate: a.due_date,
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
              No assignments yet. Create one to get started.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
