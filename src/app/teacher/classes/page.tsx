import { FileUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { FileDownloadButton } from "@/components/files/file-buttons";
import { DeleteMaterialButton, UploadMaterialDialog } from "@/components/portal/material-ui";
import { getCurrentSchoolId } from "@/features/portal/queries";

export default async function TeacherClassesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const schoolId = (await getCurrentSchoolId()) ?? "";

  const [{ data: classes }, { data: students }, { data: subjects }, { data: materials }] =
    await Promise.all([
      supabase
        .from("classes")
        .select("id, name, class_teacher_id")
        .order("name")
        .returns<{ id: string; name: string; class_teacher_id: string | null }[]>(),
      supabase
        .from("students")
        .select("class_id")
        .eq("status", "active")
        .returns<{ class_id: string | null }[]>(),
      supabase
        .from("subjects")
        .select("id, name")
        .order("name")
        .returns<{ id: string; name: string }[]>(),
      supabase
        .from("class_materials")
        .select("id, title, file_path, created_at, class:class_id(name), subject:subject_id(name)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .returns<
          {
            id: string;
            title: string;
            file_path: string;
            created_at: string;
            class: { name: string } | null;
            subject: { name: string } | null;
          }[]
        >(),
    ]);

  const countByClass = new Map<string, number>();
  for (const s of students ?? []) {
    if (s.class_id) countByClass.set(s.class_id, (countByClass.get(s.class_id) ?? 0) + 1);
  }

  const mine = (classes ?? []).filter((c) => c.class_teacher_id === user?.id);
  const others = (classes ?? []).filter((c) => c.class_teacher_id !== user?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Classes"
        description="Classes where you are the class teacher come first."
        actions={
          <UploadMaterialDialog
            schoolId={schoolId}
            classes={classes ?? []}
            subjects={subjects ?? []}
            trigger={
              <Button>
                <FileUp className="h-4 w-4" /> Share Material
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
                  <TableHead>Class</TableHead>
                  <TableHead>Active students</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...mine, ...others].map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{countByClass.get(c.id) ?? 0}</TableCell>
                    <TableCell>
                      {c.class_teacher_id === user?.id ? (
                        <Badge>Class teacher</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No classes created yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Learning materials</CardTitle>
        </CardHeader>
        <CardContent>
          {materials && materials.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Shared</TableHead>
                  <TableHead className="w-32" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.title}</TableCell>
                    <TableCell>{m.class?.name ?? "All classes"}</TableCell>
                    <TableCell>{m.subject?.name ?? "—"}</TableCell>
                    <TableCell>{m.created_at.slice(0, 10)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        <FileDownloadButton filePath={m.file_path} label="Open" />
                        <DeleteMaterialButton materialId={m.id} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing shared yet. Upload lesson notes, worksheets, or slides.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
