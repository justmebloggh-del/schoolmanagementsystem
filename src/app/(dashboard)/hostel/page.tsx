import { BedDouble, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
import { AllocateDialog, HostelDialog, ReleaseButton } from "./hostel-dialogs";

export default async function HostelPage() {
  const supabase = await createClient();
  const [{ data: hostels }, { data: allocations }, { data: students }] =
    await Promise.all([
      supabase
        .from("hostels")
        .select("id, name, capacity, warden_name")
        .is("deleted_at", null)
        .order("name")
        .returns<
          { id: string; name: string; capacity: number | null; warden_name: string | null }[]
        >(),
      supabase
        .from("hostel_allocations")
        .select(
          "id, hostel_id, room, allocated_on, hostel:hostel_id(name), student:student_id(first_name, last_name, student_code)",
        )
        .is("released_on", null)
        .order("allocated_on", { ascending: false })
        .returns<
          {
            id: string;
            hostel_id: string;
            room: string | null;
            allocated_on: string;
            hostel: { name: string } | null;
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

  const occupancy = new Map<string, number>();
  for (const a of allocations ?? []) {
    occupancy.set(a.hostel_id, (occupancy.get(a.hostel_id) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Hostel"
        description="Boarding blocks and student allocations."
        actions={
          <div className="flex gap-2">
            <HostelDialog
              trigger={
                <Button variant="outline">
                  <Plus className="h-4 w-4" /> New Hostel
                </Button>
              }
            />
            <AllocateDialog
              hostels={hostels ?? []}
              students={students ?? []}
              trigger={
                <Button>
                  <BedDouble className="h-4 w-4" /> Allocate Student
                </Button>
              }
            />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Hostels</CardTitle>
        </CardHeader>
        <CardContent>
          {hostels && hostels.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Warden</TableHead>
                  <TableHead>Occupancy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hostels.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="font-medium">{h.name}</TableCell>
                    <TableCell>{h.warden_name ?? "—"}</TableCell>
                    <TableCell>
                      {occupancy.get(h.id) ?? 0}
                      {h.capacity != null ? ` / ${h.capacity}` : ""}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No hostels yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current allocations ({allocations?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {allocations && allocations.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Hostel</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Since</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {allocations.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">
                      {a.student
                        ? `${a.student.first_name} ${a.student.last_name} (${a.student.student_code})`
                        : "—"}
                    </TableCell>
                    <TableCell>{a.hostel?.name ?? "—"}</TableCell>
                    <TableCell>{a.room ?? "—"}</TableCell>
                    <TableCell>{a.allocated_on}</TableCell>
                    <TableCell>
                      <ReleaseButton allocationId={a.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No students allocated yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
