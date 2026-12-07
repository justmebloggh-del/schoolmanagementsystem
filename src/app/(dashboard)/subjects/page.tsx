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
import { SeedGhanaDefaultsButton } from "@/components/dashboard/seed-ghana-defaults-button";
import { TEACHING_ROLES } from "@/lib/roles";
import { SubjectFormDialog } from "./subject-form-dialog";
import { DeleteSubjectButton } from "./delete-subject-button";

const STAGE_LABEL: Record<string, string> = { kg: "KG", primary: "Primary", jhs: "JHS" };

export default async function SubjectsPage() {
  const supabase = await createClient();
  const [{ data: subjects }, { data: teachers }] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, code, teacher_id, stages, teacher:teacher_id(full_name)")
      .is("deleted_at", null)
      .order("name")
      .returns<
        {
          id: string;
          name: string;
          code: string | null;
          teacher_id: string | null;
          stages: string[];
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
                  <TableHead>Stages</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{s.code ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {s.stages.length > 0 ? (
                          s.stages.map((stage) => (
                            <Badge key={stage} variant="secondary">
                              {STAGE_LABEL[stage] ?? stage}
                            </Badge>
                          ))
                        ) : (
                          "—"
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{s.teacher?.full_name ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <SubjectFormDialog
                          subjectId={s.id}
                          teachers={teachers ?? []}
                          defaultValues={{
                            name: s.name,
                            code: s.code,
                            teacherId: s.teacher_id,
                            stages: s.stages,
                          }}
                          trigger={
                            <Button variant="ghost" size="icon-sm">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          }
                        />
                        <DeleteSubjectButton subjectId={s.id} subjectName={s.name} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No subjects yet. Add one, or start from the GES subject catalog.
              </p>
              <SeedGhanaDefaultsButton />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
