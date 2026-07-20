import { createClient } from "@/lib/supabase/server";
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
import { FileDownloadButton } from "@/components/files/file-buttons";
import { getCurrentStudent } from "@/features/portal/queries";

export default async function StudentMaterialsPage() {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  // RLS already narrows this to whole-school materials plus this student's
  // class; no extra filter needed.
  const supabase = await createClient();
  const { data: materials } = await supabase
    .from("class_materials")
    .select("id, title, file_path, created_at, subject:subject_id(name)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string;
        title: string;
        file_path: string;
        created_at: string;
        subject: { name: string } | null;
      }[]
    >();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Materials"
        description={`Notes and resources shared with ${student.class?.name ?? "your class"}.`}
      />

      <Card>
        <CardContent className="pt-6">
          {materials && materials.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Shared</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.title}</TableCell>
                    <TableCell>{m.subject?.name ?? "—"}</TableCell>
                    <TableCell>{m.created_at.slice(0, 10)}</TableCell>
                    <TableCell>
                      <FileDownloadButton filePath={m.file_path} label="Download" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No materials shared with your class yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
