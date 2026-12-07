import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { ActionButton } from "@/components/dashboard/action-button";
import { activeStudentOptions } from "@/lib/students-options";
import { formatDate, fullName } from "@/lib/format";
import { markIncidentNotifiedAction, recordIncidentAction, signOffIncidentAction } from "@/features/ops/actions";

export default async function IncidentsPage() {
  const supabase = await createClient();
  const [students, { data: rows }] = await Promise.all([
    activeStudentOptions(),
    supabase
      .from("incident_records")
      .select("id, incident_date, kind, location, description, action_taken, status, parent_notified, student:student_id(first_name, last_name)")
      .order("incident_date", { ascending: false })
      .limit(100)
      .returns<
        {
          id: string;
          incident_date: string;
          kind: string;
          location: string | null;
          description: string;
          action_taken: string | null;
          status: string;
          parent_notified: boolean;
          student: { first_name: string; last_name: string } | null;
        }[]
      >(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Incidents"
        description="Dated records of accidents and behaviour. Each one is signed off by the head, and parents are told the same day."
        actions={
          <RecordDialog
            title="Record an incident"
            triggerLabel="Record incident"
            action={recordIncidentAction}
            successMessage="Incident recorded"
            fields={[
              { name: "studentId", label: "Child", type: "select", required: true, options: students, placeholder: "Select a student" },
              { name: "kind", label: "Type", type: "select", options: [{ value: "accident", label: "Accident" }, { value: "behaviour", label: "Behaviour" }] },
              { name: "incidentDate", label: "Date", type: "date" },
              { name: "location", label: "Where it happened", type: "text" },
              { name: "description", label: "What happened", type: "textarea", required: true },
              { name: "actionTaken", label: "What was done", type: "textarea" },
            ]}
          />
        }
      />
      <Card>
        <CardContent className="pt-6">
          {rows && rows.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Child</TableHead>
                  <TableHead>What happened</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{formatDate(r.incident_date)}</TableCell>
                    <TableCell className="font-medium">{fullName(r.student)}</TableCell>
                    <TableCell>
                      <span className="capitalize">{r.kind}</span>
                      {r.location ? ` at ${r.location}` : ""}: {r.description}
                      {r.action_taken && <p className="text-xs text-muted-foreground">Done: {r.action_taken}</p>}
                    </TableCell>
                    <TableCell className="space-y-1">
                      <Badge variant={r.status === "signed_off" ? "default" : "outline"}>
                        {r.status === "signed_off" ? "Signed off" : "Awaiting sign-off"}
                      </Badge>
                      <p className="text-xs text-muted-foreground">{r.parent_notified ? "Parent told" : "Parent not yet told"}</p>
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      {!r.parent_notified && <ActionButton label="Parent told" action={markIncidentNotifiedAction.bind(null, r.id)} />}
                      {r.status !== "signed_off" && <ActionButton label="Sign off" variant="default" action={signOffIncidentAction.bind(null, r.id)} successMessage="Signed off" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">No incidents recorded. That is good news.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
