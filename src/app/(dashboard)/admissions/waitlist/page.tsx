import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { ActionButton } from "@/components/dashboard/action-button";
import { formatDate } from "@/lib/format";
import { addToWaitlistAction, markOfferedAction } from "@/features/ops/actions";

export default async function WaitlistPage() {
  const supabase = await createClient();
  const [{ data: queue }, { data: pending }] = await Promise.all([
    supabase
      .from("admission_waitlist")
      .select("id, admission_id, level, position, offered_at, admission:admission_id(first_name, last_name, guardian_name, guardian_email)")
      .order("level")
      .order("position")
      .returns<
        {
          id: string;
          admission_id: string;
          level: string;
          position: number;
          offered_at: string | null;
          admission: { first_name: string; last_name: string; guardian_name: string | null; guardian_email: string | null } | null;
        }[]
      >(),
    supabase
      .from("admissions")
      .select("id, first_name, last_name, applying_for_level, submitted_at")
      .eq("status", "pending")
      .order("submitted_at")
      .returns<{ id: string; first_name: string; last_name: string; applying_for_level: string | null; submitted_at: string }[]>(),
  ]);
  const queued = new Set((queue ?? []).map((q) => q.admission_id));
  const waiting = (pending ?? []).filter((a) => !queued.has(a.id));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Waitlist" description="When a class is full, applicants queue in order and are offered places in order." />
      <Card>
        <CardHeader>
          <CardTitle>Queue</CardTitle>
        </CardHeader>
        <CardContent>
          {queue && queue.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Level</TableHead>
                  <TableHead>#</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Guardian</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell>{q.level}</TableCell>
                    <TableCell>{q.position}</TableCell>
                    <TableCell className="font-medium">{q.admission ? `${q.admission.first_name} ${q.admission.last_name}` : "—"}</TableCell>
                    <TableCell>{q.admission?.guardian_name ?? q.admission?.guardian_email ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {q.offered_at ? <Badge>Offered {formatDate(q.offered_at)}</Badge> : <ActionButton label="Mark offered" action={markOfferedAction.bind(null, q.id)} successMessage="Marked as offered" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nobody is waiting.</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Pending applications</CardTitle>
        </CardHeader>
        <CardContent>
          {waiting.length > 0 ? (
            <ul className="divide-y">
              {waiting.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="font-medium">
                      {a.first_name} {a.last_name}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {a.applying_for_level ?? "No level"} · applied {formatDate(a.submitted_at)}
                    </span>
                  </span>
                  <ActionButton label="Add to waitlist" action={addToWaitlistAction.bind(null, a.id)} successMessage="Added to the waitlist" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No pending applications.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
