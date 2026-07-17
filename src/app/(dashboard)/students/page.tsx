import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import type { StudentStatus } from "@/types/database";
import { StatusFilter } from "./status-filter";

const PAGE_SIZE = 20;

const STUDENT_STATUSES: StudentStatus[] = [
  "active",
  "graduated",
  "suspended",
  "withdrawn",
  "transferred",
];

const STATUS_VARIANT: Record<StudentStatus, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  graduated: "secondary",
  suspended: "destructive",
  withdrawn: "outline",
  transferred: "outline",
};

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; unassigned?: string }>;
}) {
  const { q, status, page: pageParam, unassigned } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();
  let query = supabase
    .from("students")
    .select("id, first_name, last_name, student_code, status, classes(id, name)", {
      count: "exact",
    })
    .order("last_name", { ascending: true })
    .range(from, to);

  if (q) {
    query = query.or(
      `first_name.ilike.%${q}%,last_name.ilike.%${q}%,student_code.ilike.%${q}%`,
    );
  }
  const statusFilter = STUDENT_STATUSES.find((s) => s === status);
  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }
  if (unassigned === "1") {
    query = query.is("class_id", null);
  }

  const { data: students, count } = await query.returns<
    { id: string; first_name: string; last_name: string; student_code: string; status: StudentStatus; classes: { id: string; name: string } | null }[]
  >();

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (unassigned === "1") params.set("unassigned", "1");
    params.set("page", String(targetPage));
    return `/students?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Students"
        description={`${count ?? 0} total${unassigned === "1" ? " · showing unassigned students" : ""}`}
        actions={
          <Button
            nativeButton={false}
            render={
              <Link href="/students/new">
                <Plus className="h-4 w-4" /> Add Student
              </Link>
            }
          />
        }
      />

      <div className="flex flex-wrap gap-2">
        <form className="relative min-w-48 flex-1" action="/students">
          {status && <input type="hidden" name="status" value={status} />}
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by name or student ID..."
            className="pl-8"
          />
        </form>
        <StatusFilter status={status} />
      </div>

      <Card>
        <CardContent className="pt-6">
          {students && students.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Class</TableHead>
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
                        {s.classes ? (
                          <Link href={`/classes/${s.classes.id}`} className="hover:underline">
                            {s.classes.name}
                          </Link>
                        ) : (
                          "Unassigned"
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[s.status] ?? "outline"} className="capitalize">
                          {s.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      nativeButton={false}
                      render={<Link href={pageHref(page - 1)}>Previous</Link>}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      nativeButton={false}
                      render={<Link href={pageHref(page + 1)}>Next</Link>}
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {q || status
                ? "No students match your search."
                : "No students yet. Add your first student to get started."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
