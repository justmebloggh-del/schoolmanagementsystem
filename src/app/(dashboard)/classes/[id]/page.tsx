import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  graduated: "secondary",
  suspended: "destructive",
  withdrawn: "outline",
  transferred: "outline",
};

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: cls }, { data: students }] = await Promise.all([
    supabase
      .from("classes")
      .select("id, name, level, stream, capacity, teacher:class_teacher_id(id, full_name)")
      .eq("id", id)
      .single<{
        id: string;
        name: string;
        level: string | null;
        stream: string | null;
        capacity: number | null;
        teacher: { id: string; full_name: string } | null;
      }>(),
    supabase
      .from("students")
      .select("id, first_name, last_name, student_code, status")
      .eq("class_id", id)
      .order("last_name"),
  ]);

  if (!cls) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={cls.name}
        description={`${cls.level ?? "—"}${cls.stream ? ` · Stream ${cls.stream}` : ""}${
          cls.teacher ? ` · Class teacher: ${cls.teacher.full_name}` : ""
        }`}
      />

      <Card>
        <CardHeader>
          <CardTitle>Students in this class ({students?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {students && students.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      <Link href={`/students/${s.id}`} className="hover:underline">
                        {s.first_name} {s.last_name}
                      </Link>
                    </TableCell>
                    <TableCell>{s.student_code}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[s.status] ?? "outline"} className="capitalize">
                        {s.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No students assigned to this class yet.{" "}
              <Link href="/students/new" className="text-primary underline">
                Add a student
              </Link>
              .
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
