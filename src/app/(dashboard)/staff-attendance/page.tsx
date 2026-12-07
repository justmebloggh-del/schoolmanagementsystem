import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { ActionButton } from "@/components/dashboard/action-button";
import { formatDate, formatTime } from "@/lib/format";
import { addStaffDocumentAction, clockInAction, clockOutAction } from "@/features/ops/actions";

const SOON_DAYS = 60;

// Kept outside the component: reading the clock is impure during render.
const currentTime = () => Date.now();

export default async function StaffAttendancePage() {
  const supabase = await createClient();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const [{ data: today }, { data: docs }, { data: staff }] = await Promise.all([
    supabase
      .from("staff_clockings")
      .select("id, clock_in, clock_out, person:profile_id(full_name)")
      .gte("clock_in", startOfToday.toISOString())
      .order("clock_in", { ascending: false })
      .returns<{ id: string; clock_in: string; clock_out: string | null; person: { full_name: string | null } | null }[]>(),
    supabase
      .from("staff_documents")
      .select("id, title, doc_type, expires_on, person:profile_id(full_name)")
      .order("expires_on")
      .returns<{ id: string; title: string; doc_type: string; expires_on: string | null; person: { full_name: string | null } | null }[]>(),
    supabase
      .from("profiles")
      .select("id, full_name")
      .not("role", "in", "(student,parent,super_admin)")
      .order("full_name")
      .returns<{ id: string; full_name: string | null }[]>(),
  ]);

  const now = currentTime();
  const onDuty = (today ?? []).filter((c) => !c.clock_out).length;
  const expiring = (docs ?? []).filter(
    (d): d is typeof d & { expires_on: string } => !!d.expires_on && new Date(d.expires_on).getTime() - now < SOON_DAYS * 86_400_000,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Staff attendance"
        description={`Who is at work today, and whose documents are running out. ${onDuty} on duty now.`}
        actions={
          <>
            <ActionButton label="Clock in" variant="default" action={clockInAction} successMessage="Clocked in" />
            <ActionButton label="Clock out" action={clockOutAction} successMessage="Clocked out" />
            <RecordDialog
              title="Track a staff document"
              triggerLabel="Add document"
              action={addStaffDocumentAction}
              successMessage="Document added"
              fields={[
                { name: "profileId", label: "Staff member", type: "select", required: true, placeholder: "Select staff", options: (staff ?? []).map((s) => ({ value: s.id, label: s.full_name ?? "Unnamed" })) },
                { name: "title", label: "Title", type: "text", required: true, placeholder: "Teaching licence, contract..." },
                { name: "docType", label: "Type", type: "select", options: [{ value: "certificate", label: "Certificate" }, { value: "contract", label: "Contract" }, { value: "id_card", label: "ID card" }, { value: "licence", label: "Licence" }, { value: "other", label: "Other" }] },
                { name: "expiresOn", label: "Expires on", type: "date" },
              ]}
            />
          </>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Today</CardTitle>
        </CardHeader>
        <CardContent>
          {today && today.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff</TableHead>
                  <TableHead>In</TableHead>
                  <TableHead>Out</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {today.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.person?.full_name ?? "—"}</TableCell>
                    <TableCell>{formatTime(c.clock_in)}</TableCell>
                    <TableCell>{c.clock_out ? formatTime(c.clock_out) : <Badge variant="outline">At work</Badge>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nobody has clocked in yet today.</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Documents expiring within {SOON_DAYS} days</CardTitle>
        </CardHeader>
        <CardContent>
          {expiring.length > 0 ? (
            <ul className="divide-y text-sm">
              {expiring.map((d) => {
                const expired = new Date(d.expires_on).getTime() < now;
                return (
                  <li key={d.id} className="flex items-center justify-between py-2">
                    <span>
                      <span className="font-medium">{d.person?.full_name ?? "—"}</span> · {d.title}
                    </span>
                    <Badge variant={expired ? "destructive" : "outline"}>
                      {expired ? "Expired" : "Expires"} {formatDate(d.expires_on)}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing is about to expire.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
