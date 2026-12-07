import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { ActionButton } from "@/components/dashboard/action-button";
import { activeStudentOptions } from "@/lib/students-options";
import { formatDate, formatTime, fullName } from "@/lib/format";
import { markExeatReturnedAction, recordExeatAction } from "@/features/ops/actions";

export default async function ExeatsPage() {
  const supabase = await createClient();
  const [students, { data: rows }] = await Promise.all([
    activeStudentOptions(),
    supabase
      .from("exeats")
      .select("id, reason, departed_at, expected_return_at, returned_at, collected_by, student:student_id(first_name, last_name)")
      .order("departed_at", { ascending: false })
      .limit(100)
      .returns<
        {
          id: string;
          reason: string | null;
          departed_at: string;
          expected_return_at: string | null;
          returned_at: string | null;
          collected_by: string | null;
          student: { first_name: string; last_name: string } | null;
        }[]
      >(),
  ]);
  const out = (rows ?? []).filter((r) => !r.returned_at).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Exeats"
        description={`When boarders leave and come back. ${out} currently out.`}
        actions={
          <RecordDialog
            title="Record an exeat"
            triggerLabel="Record exeat"
            action={recordExeatAction}
            successMessage="Exeat recorded"
            fields={[
              { name: "studentId", label: "Boarder", type: "select", required: true, options: students, placeholder: "Select a student" },
              { name: "reason", label: "Reason", type: "text" },
              { name: "collectedBy", label: "Collected by", type: "text" },
              { name: "expectedReturn", label: "Expected back", type: "datetime-local" },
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
                  <TableHead>Left</TableHead>
                  <TableHead>Boarder</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Collected by</TableHead>
                  <TableHead>Back</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {formatDate(r.departed_at)} {formatTime(r.departed_at)}
                    </TableCell>
                    <TableCell className="font-medium">{fullName(r.student)}</TableCell>
                    <TableCell>{r.reason ?? "—"}</TableCell>
                    <TableCell>{r.collected_by ?? "—"}</TableCell>
                    <TableCell>
                      {r.returned_at ? (
                        <Badge variant="default">{formatDate(r.returned_at)} {formatTime(r.returned_at)}</Badge>
                      ) : (
                        <Badge variant="outline">Out{r.expected_return_at ? ` until ${formatDate(r.expected_return_at)}` : ""}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!r.returned_at && <ActionButton label="Mark returned" action={markExeatReturnedAction.bind(null, r.id)} successMessage="Marked as returned" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">No exeats recorded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
