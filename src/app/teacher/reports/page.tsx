import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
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
import { getCurrentSchoolId } from "@/features/portal/queries";
import type { StaffReportType } from "@/types/database";
import { SubmitReportDialog } from "./submit-report-dialog";

const REPORT_TYPE_LABEL: Record<StaffReportType, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  term: "Term",
  department: "Department",
  academic: "Academic",
  field_trip: "Field Trip",
  incident: "Incident",
};

export default async function TeacherReportsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const schoolId = (await getCurrentSchoolId()) ?? "";
  const { data: reports } = await supabase
    .from("staff_reports")
    .select("id, report_type, title, created_at, attachment_path")
    .eq("author_id", user?.id ?? "")
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string;
        report_type: StaffReportType;
        title: string;
        created_at: string;
        attachment_path: string | null;
      }[]
    >();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Everything you submit here is visible to the administration."
        actions={<SubmitReportDialog schoolId={schoolId} />}
      />

      <Card>
        <CardContent className="pt-6">
          {reports && reports.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.title}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{REPORT_TYPE_LABEL[r.report_type]}</Badge>
                    </TableCell>
                    <TableCell>{r.created_at.slice(0, 10)}</TableCell>
                    <TableCell>
                      {r.attachment_path ? (
                        <FileDownloadButton filePath={r.attachment_path} label="File" />
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              You have not submitted any reports yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
