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
import type { LeaveStatus } from "@/types/database";

const STATUS_VARIANT: Record<LeaveStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

// Server component: lists the signed-in user's own leave requests
// (RLS returns only their rows for non-admins).
export async function MyLeaveRequests() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: requests } = await supabase
    .from("leave_requests")
    .select("id, start_date, end_date, reason, status, review_note")
    .eq("requester_id", user?.id ?? "")
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string;
        start_date: string;
        end_date: string;
        reason: string;
        status: LeaveStatus;
        review_note: string | null;
      }[]
    >();

  return (
    <Card>
      <CardContent className="pt-6">
        {requests && requests.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dates</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">
                    {r.start_date} → {r.end_date}
                  </TableCell>
                  <TableCell>{r.reason}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[r.status]} className="capitalize">
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{r.review_note ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No leave requests yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
