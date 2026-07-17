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
import { TEACHING_ROLES } from "@/lib/roles";
import { SubjectFormDialog } from "./subject-form-dialog";

export default async function SubjectsPage() {
  const supabase = await createClient();
  const [{ data: subjects }, { data: teachers }] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, code, teacher_id, teacher:teacher_id(full_name)")
      .order("name")
      .returns<
        {
          id: string;
          name: string;
          code: string | null;
          teacher_id: string | null;
          teacher: { full_name: string } | null;
        }[]
      >(),
    supabase
      .from("profiles")
      .select("id, full_name")
      .in("role", TEACHING_ROLES)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("full_name"),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Subjects"
        description="The subject catalog taught across your school."
        actions={
          <SubjectFormDialog
            teachers={teachers ?? []}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New Subject
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {subjects && subjects.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{s.code ?? "—"}</TableCell>
                    <TableCell>{s.teacher?.full_name ?? "—"}</TableCell>
                    <TableCell>
                      <SubjectFormDialog
                        subjectId={s.id}
                        teachers={teachers ?? []}
                        defaultValues={{
                          name: s.name,
                          code: s.code,
                          teacherId: s.teacher_id,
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
              No subjects yet. Add one to build your school&apos;s catalog.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
