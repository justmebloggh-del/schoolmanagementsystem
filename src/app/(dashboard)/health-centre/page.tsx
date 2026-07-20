import { Plus } from "lucide-react";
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
import { VisitDialog } from "./visit-dialog";

export default async function HealthCentrePage() {
  const supabase = await createClient();
  const [{ data: visits }, { data: students }] = await Promise.all([
    supabase
      .from("health_visits")
      .select(
        "id, visit_date, complaint, treatment, notes, student:student_id(first_name, last_name, student_code)",
      )
      .order("visit_date", { ascending: false })
      .limit(50)
      .returns<
        {
          id: string;
          visit_date: string;
          complaint: string;
          treatment: string | null;
          notes: string | null;
          student: {
            first_name: string;
            last_name: string;
            student_code: string;
          } | null;
        }[]
      >(),
    supabase
      .from("students")
      .select("id, first_name, last_name, student_code")
      .eq("status", "active")
      .order("last_name")
      .returns<
        { id: string; first_name: string; last_name: string; student_code: string }[]
      >(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Health Centre"
        description="Student visits to the school clinic. Visible to admins and the nurse only."
        actions={
          <VisitDialog
            students={students ?? []}
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> Record Visit
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="pt-6">
          {visits && visits.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Complaint</TableHead>
                  <TableHead>Treatment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visits.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>{v.visit_date}</TableCell>
                    <TableCell className="font-medium">
                      {v.student
                        ? `${v.student.first_name} ${v.student.last_name}`
                        : "—"}
                    </TableCell>
                    <TableCell>{v.complaint}</TableCell>
                    <TableCell>{v.treatment ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No visits recorded yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
