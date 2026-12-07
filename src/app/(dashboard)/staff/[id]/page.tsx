import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { ROLE_LABELS } from "@/lib/roles";
import type { Role } from "@/types/database";
import { ResetPasswordButton } from "@/components/provisioning/provisioning-ui";
import { SignatureUpload } from "@/components/dashboard/signature-upload";
import { updateStaffSignatureAction } from "@/features/staff-signature/actions";
import { getCurrentSchoolId } from "@/features/portal/queries";
import { DeactivateButton } from "./deactivate-button";

interface StaffDetail {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  job_title: string | null;
  department: string | null;
  employment_date: string | null;
  signature_url: string | null;
  is_active: boolean;
  deleted_at: string | null;
}

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: staff }, schoolId] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, email, phone, role, job_title, department, employment_date, signature_url, is_active, deleted_at",
      )
      .eq("id", id)
      .single<StaffDetail>(),
    getCurrentSchoolId(),
  ]);

  if (!staff) {
    notFound();
  }

  const isDeactivated = staff.deleted_at !== null;
  const isOwner = staff.role === "school_owner";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={staff.full_name}
        description={ROLE_LABELS[staff.role]}
        actions={
          <>
            {isDeactivated ? (
              <Badge variant="outline">Deactivated</Badge>
            ) : staff.is_active ? (
              <Badge>Active</Badge>
            ) : (
              <Badge variant="secondary">Pending approval</Badge>
            )}
            {!isOwner && (
              <>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href={`/staff/${staff.id}/edit`}>
                      <Pencil className="h-4 w-4" /> Edit
                    </Link>
                  }
                />
                <ResetPasswordButton profileId={staff.id} accountName={staff.full_name} />
                <DeactivateButton
                  staffId={staff.id}
                  staffName={staff.full_name}
                  isDeactivated={isDeactivated}
                />
              </>
            )}
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Staff information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <Field label="Email" value={staff.email ?? "—"} />
          <Field label="Phone" value={staff.phone ?? "—"} />
          <Field label="Job title" value={staff.job_title ?? "—"} />
          <Field label="Department" value={staff.department ?? "—"} />
          <Field
            label="Employment date"
            value={
              staff.employment_date
                ? new Date(staff.employment_date).toLocaleDateString()
                : "—"
            }
          />
        </CardContent>
      </Card>

      {schoolId && (
        <Card>
          <CardHeader>
            <CardTitle>Signature</CardTitle>
          </CardHeader>
          <CardContent>
            <SignatureUpload
              path={`${schoolId}/staff/${staff.id}`}
              currentUrl={staff.signature_url}
              label="Scanned signature"
              onUploaded={(url) => updateStaffSignatureAction(staff.id, url)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5">{value}</div>
    </div>
  );
}
