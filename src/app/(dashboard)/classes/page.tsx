import Link from "next/link";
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
import { ClassFormDialog } from "./class-form-dialog";

export default async function ClassesPage() {
  const supabase = await createClient();
  const [{ data: classes }, { data: teachers }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, name, level, stream, capacity, class_teacher_id, teacher:class_teacher_id(full_name), students(count)")
      .order("name")
      .returns<
        {
          id: string;
          name: string;
          level: string | null;
          stream: string | null;
          capacity: number | null;
          class_teacher_id: string | null;
          teacher: { full_name: string } | null;
          students: { count: number }[];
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
        title="Classes"
        description="Organize students into classes and streams."
        actions={
          <ClassFormDialog
            teachers={teachers ?? []}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New Class
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {classes && classes.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Stream</TableHead>
                  <TableHead>Class teacher</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <Link href={`/classes/${c.id}`} className="hover:underline">
                        {c.name}
                      </Link>
                    </TableCell>
                    <TableCell>{c.level ?? "—"}</TableCell>
                    <TableCell>{c.stream ?? "—"}</TableCell>
                    <TableCell>{c.teacher?.full_name ?? "—"}</TableCell>
                    <TableCell>{c.students?.[0]?.count ?? 0}</TableCell>
                    <TableCell>
                      <ClassFormDialog
                        classId={c.id}
                        teachers={teachers ?? []}
                        defaultValues={{
                          name: c.name,
                          level: c.level,
                          stream: c.stream,
                          classTeacherId: c.class_teacher_id,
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
              No classes yet. Create one to start admitting students.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
