import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AdmissionStatus } from "@/types/database";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReviewActions } from "./review-actions";

const STATUS_VARIANT: Record<AdmissionStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  approved: "default",
  rejected: "destructive",
  withdrawn: "secondary",
};

interface AdmissionDetail {
  id: string;
  first_name: string;
  last_name: string;
  gender: string | null;
  date_of_birth: string | null;
  applying_for_level: string | null;
  address: string | null;
  guardian_name: string | null;
  guardian_relationship: string | null;
  guardian_phone: string | null;
  guardian_email: string | null;
  notes: string | null;
  status: AdmissionStatus;
  submitted_at: string;
  rejection_reason: string | null;
  resulting_student_id: string | null;
}

export default async function AdmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: admission }, { data: classes }] = await Promise.all([
    supabase
      .from("admissions")
      .select(
        "id, first_name, last_name, gender, date_of_birth, applying_for_level, address, guardian_name, guardian_relationship, guardian_phone, guardian_email, notes, status, submitted_at, rejection_reason, resulting_student_id",
      )
      .eq("id", id)
      .single<AdmissionDetail>(),
    supabase.from("classes").select("id, name, level").order("name"),
  ]);

  if (!admission) {
    notFound();
  }

  const applicantName = `${admission.first_name} ${admission.last_name}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={applicantName}
        description={`Submitted ${new Date(admission.submitted_at).toLocaleDateString()}`}
        actions={
          <>
            <Badge variant={STATUS_VARIANT[admission.status]} className="capitalize">
              {admission.status}
            </Badge>
            {admission.status === "pending" && (
              <ReviewActions
                admissionId={admission.id}
                applicantName={applicantName}
                applyingForLevel={admission.applying_for_level}
                classes={classes ?? []}
              />
            )}
          </>
        }
      />

      {admission.status === "approved" && admission.resulting_student_id && (
        <Card className="border-secondary">
          <CardContent className="pt-6 text-sm">
            Admitted.{" "}
            <Link
              href={`/students/${admission.resulting_student_id}`}
              className="font-medium text-primary underline"
            >
              View student record
            </Link>
          </CardContent>
        </Card>
      )}

      {admission.status === "rejected" && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-sm">
            <span className="font-medium">Rejected.</span>{" "}
            {admission.rejection_reason || "No reason given."}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Student information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <Field label="Applying for" value={admission.applying_for_level ?? "—"} />
          <Field label="Gender" value={admission.gender ?? "—"} className="capitalize" />
          <Field
            label="Date of birth"
            value={
              admission.date_of_birth
                ? new Date(admission.date_of_birth).toLocaleDateString()
                : "—"
            }
          />
          <Field label="Address" value={admission.address ?? "—"} className="sm:col-span-2" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guardian</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <Field label="Name" value={admission.guardian_name ?? "—"} />
          <Field label="Relationship" value={admission.guardian_relationship ?? "—"} />
          <Field label="Phone" value={admission.guardian_phone ?? "—"} />
          <Field label="Email" value={admission.guardian_email ?? "—"} />
        </CardContent>
      </Card>

      {admission.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{admission.notes}</CardContent>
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
