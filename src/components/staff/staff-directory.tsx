import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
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
import { LinkTabs } from "@/components/dashboard/link-tabs";
import { ROLE_LABELS } from "@/lib/roles";
import type { Role } from "@/types/database";

interface StaffRow {
  id: string;
  full_name: string;
  email: string | null;
  role: Role;
  job_title: string | null;
  department: string | null;
  is_active: boolean;
}

export async function StaffDirectory({
  basePath,
  roleFilter,
  activeTab,
  emptyMessage,
  extraQuery = "",
}: {
  basePath: string;
  roleFilter?: Role[];
  activeTab: "active" | "deactivated";
  emptyMessage: string;
  /** Extra query params to keep on the tab links, e.g. "&group=teaching". */
  extraQuery?: string;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, job_title, department, is_active")
    .order("full_name");

  query = activeTab === "active" ? query.is("deleted_at", null) : query.not("deleted_at", "is", null);

  if (roleFilter) {
    query = query.in("role", roleFilter);
  }

  const { data: staff } = await query.returns<StaffRow[]>();

  const tabs = [
    { value: "active", label: "Active", href: `${basePath}?tab=active${extraQuery}` },
    { value: "deactivated", label: "Deactivated", href: `${basePath}?tab=deactivated${extraQuery}` },
  ];

  return (
    <div className="space-y-6">
      <LinkTabs tabs={tabs} active={activeTab} />

      <Card>
        <CardContent className="pt-6">
          {staff && staff.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Job title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      <Link href={`/staff/${s.id}`} className="hover:underline">
                        {s.full_name}
                      </Link>
                      {s.email && (
                        <div className="text-xs text-muted-foreground">{s.email}</div>
                      )}
                    </TableCell>
                    <TableCell>{ROLE_LABELS[s.role]}</TableCell>
                    <TableCell>{s.job_title ?? "—"}</TableCell>
                    <TableCell>{s.department ?? "—"}</TableCell>
                    <TableCell>
                      {activeTab === "deactivated" ? (
                        <Badge variant="outline">Deactivated</Badge>
                      ) : s.is_active ? (
                        <Badge>Active</Badge>
                      ) : (
                        <Badge variant="secondary">Pending approval</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">{emptyMessage}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
