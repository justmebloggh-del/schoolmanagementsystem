import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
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
import { LinkTabs } from "@/components/dashboard/link-tabs";
import type { AdmissionStatus } from "@/types/database";

const STATUS_VARIANT: Record<AdmissionStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  approved: "default",
  rejected: "destructive",
  withdrawn: "secondary",
};

export default async function AdmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const reviewableStatuses: AdmissionStatus[] = ["pending", "approved", "rejected"];
  const activeTab: AdmissionStatus = reviewableStatuses.includes(status as AdmissionStatus)
    ? (status as AdmissionStatus)
    : "pending";

  const supabase = await createClient();
  const [{ data: applications }, { count: pendingCount }] = await Promise.all([
    supabase
      .from("admissions")
      .select("id, first_name, last_name, applying_for_level, submitted_at, status")
      .eq("status", activeTab)
      .order("submitted_at", { ascending: activeTab !== "pending" }),
    supabase
      .from("admissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const tabs = [
    { value: "pending", label: `Pending${pendingCount ? ` (${pendingCount})` : ""}`, href: "/admissions?status=pending" },
    { value: "approved", label: "Approved", href: "/admissions?status=approved" },
    { value: "rejected", label: "Rejected", href: "/admissions?status=rejected" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Admissions"
        description="Review applications and admit new students."
        actions={
          <Button
            nativeButton={false}
            render={
              <Link href="/admissions/new">
                <Plus className="h-4 w-4" /> Log Application
              </Link>
            }
          />
        }
      />

      <LinkTabs tabs={tabs} active={activeTab} />

      <Card>
        <CardContent className="pt-6">
          {applications && applications.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Applying for</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">
                      <Link href={`/admissions/${a.id}`} className="hover:underline">
                        {a.first_name} {a.last_name}
                      </Link>
                    </TableCell>
                    <TableCell>{a.applying_for_level ?? "—"}</TableCell>
                    <TableCell>{new Date(a.submitted_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[a.status as AdmissionStatus]} className="capitalize">
                        {a.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No {activeTab} applications.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
