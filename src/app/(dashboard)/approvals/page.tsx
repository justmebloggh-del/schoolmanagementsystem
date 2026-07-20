import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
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
import { ROLE_LABELS } from "@/lib/roles";
import type { LeaveStatus, Role, StaffReportType } from "@/types/database";
import { FileDownloadButton } from "@/components/files/file-buttons";
import { ReviewLeaveButtons } from "./review-buttons";

const REPORT_TYPE_LABEL: Record<StaffReportType, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  term: "Term",
  department: "Department",
  academic: "Academic",
  field_trip: "Field Trip",
  incident: "Incident",
};

const STATUS_VARIANT: Record<LeaveStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

export default async function ApprovalsPage() {
  const supabase = await createClient();
  const [{ data: leave }, { data: reports }] = await Promise.all([
    supabase
      .from("leave_requests")
      .select(
        "id, start_date, end_date, reason, status, review_note, requester:requester_id(full_name, role)",
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<
        {
          id: string;
          start_date: string;
          end_date: string;
          reason: string;
          status: LeaveStatus;
          review_note: string | null;
          requester: { full_name: string; role: Role } | null;
        }[]
      >(),
    supabase
      .from("staff_reports")
      .select("id, report_type, title, body, created_at, attachment_path, author:author_id(full_name)")
      .order("created_at", { ascending: false })
      .limit(50)
      .returns<
        {
          id: string;
          report_type: StaffReportType;
          title: string;
          body: string;
          created_at: string;
          attachment_path: string | null;
          author: { full_name: string } | null;
        }[]
      >(),
  ]);

  const pending = (leave ?? []).filter((l) => l.status === "pending");
  const decided = (leave ?? []).filter((l) => l.status !== "pending");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Approvals & Reports"
        description="Leave requests from students and staff, and reports submitted by staff."
      />

      <Card>
        <CardHeader>
          <CardTitle>Pending leave requests ({pending.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {pending.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Who</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="w-44" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">
                      {l.requester?.full_name ?? "—"}
                      <span className="block text-xs text-muted-foreground">
                        {l.requester ? ROLE_LABELS[l.requester.role] : ""}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {l.start_date} → {l.end_date}
                    </TableCell>
                    <TableCell>{l.reason}</TableCell>
                    <TableCell>
                      <ReviewLeaveButtons requestId={l.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing waiting for review.
            </p>
          )}
        </CardContent>
      </Card>

      {decided.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Recently decided</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Who</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {decided.slice(0, 10).map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.requester?.full_name ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {l.start_date} → {l.end_date}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[l.status]} className="capitalize">
                        {l.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Staff reports</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {reports && reports.length > 0 ? (
            reports.map((r) => (
              <div key={r.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{r.title}</p>
                  <Badge variant="secondary">{REPORT_TYPE_LABEL[r.report_type]}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {r.author?.full_name ?? "—"} · {r.created_at.slice(0, 10)}
                </p>
                <p className="mt-2 text-sm whitespace-pre-wrap">{r.body}</p>
                {r.attachment_path ? (
                  <div className="mt-2">
                    <FileDownloadButton filePath={r.attachment_path} label="Attachment" />
                  </div>
                ) : null}
              </div>
            ))
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No staff reports submitted yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
