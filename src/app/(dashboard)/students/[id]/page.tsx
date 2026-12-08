import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ProvisionStudentButton,
  ResetPasswordButton,
  ToggleActiveButton,
  ProvisionParentButton,
} from "@/components/provisioning/provisioning-ui";
import { WithdrawButton } from "./withdraw-button";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  graduated: "secondary",
  suspended: "destructive",
  withdrawn: "outline",
  transferred: "outline",
};

interface StudentDetail {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  gender: string | null;
  date_of_birth: string | null;
  status: string;
  admission_date: string;
  address: string | null;
  profile_id: string | null;
  profile: { is_active: boolean } | null;
  classes: { id: string; name: string } | null;
  student_guardians: {
    is_primary: boolean;
    guardians: {
      id: string;
      profile_id: string | null;
      full_name: string;
      relationship: string | null;
      phone: string | null;
      email: string | null;
    } | null;
  }[];
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select(
      `id, first_name, last_name, student_code, gender, date_of_birth, status, admission_date, address,
       profile_id, profile:profile_id(is_active),
       classes(id, name),
       student_guardians(is_primary, guardians(id, profile_id, full_name, relationship, phone, email))`,
    )
    .eq("id", id)
    .single<StudentDetail>();

  if (!student) {
    notFound();
  }

  const guardian = student.student_guardians.find((g) => g.is_primary)?.guardians;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={`${student.first_name} ${student.last_name}`}
        description={student.student_code}
        actions={
          <>
            <Badge variant={STATUS_VARIANT[student.status] ?? "outline"} className="capitalize">
              {student.status}
            </Badge>
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link href={`/students/${student.id}/edit`}>
                  <Pencil className="h-4 w-4" /> Edit
                </Link>
              }
            />
            {student.status === "active" && (
              <WithdrawButton
                studentId={student.id}
                studentName={`${student.first_name} ${student.last_name}`}
              />
            )}
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Portal access</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {student.profile_id ? (
            <>
              <p className="text-sm text-muted-foreground">
                Portal account{" "}
                {student.profile?.is_active === false ? (
                  <Badge variant="destructive">Suspended</Badge>
                ) : (
                  <Badge>Active</Badge>
                )}{" "}
                — the student signs in with their issued username.
              </p>
              <div className="flex flex-wrap gap-2">
                <ResetPasswordButton
                  profileId={student.profile_id}
                  accountName={`${student.first_name} ${student.last_name}`}
                />
                <ToggleActiveButton
                  profileId={student.profile_id}
                  isActive={student.profile?.is_active !== false}
                />
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                No portal account yet. Only administrators can issue login
                credentials — students cannot register themselves.
              </p>
              <ProvisionStudentButton
                studentId={student.id}
                studentName={`${student.first_name} ${student.last_name}`}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Class
            </div>
            <div className="mt-0.5">
              {student.classes ? (
                <Link href={`/classes/${student.classes.id}`} className="text-primary hover:underline">
                  {student.classes.name}
                </Link>
              ) : (
                "Unassigned"
              )}
            </div>
          </div>
          <Field label="Gender" value={student.gender ?? "—"} className="capitalize" />
          <Field
            label="Date of birth"
            value={student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : "—"}
          />
          <Field
            label="Admission date"
            value={new Date(student.admission_date).toLocaleDateString()}
          />
          <Field label="Address" value={student.address ?? "—"} className="sm:col-span-2" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guardian</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          {guardian ? (
            <>
              <Field label="Name" value={guardian.full_name} />
              <Field label="Relationship" value={guardian.relationship ?? "—"} />
              <Field label="Phone" value={guardian.phone ?? "—"} />
              <Field label="Email" value={guardian.email ?? "—"} />
              <div className="sm:col-span-2">
                {guardian.profile_id ? (
                  <p className="text-sm text-muted-foreground">Has a parent portal login.</p>
                ) : (
                  <ProvisionParentButton guardianId={guardian.id} guardianName={guardian.full_name} />
                )}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground sm:col-span-2">No guardian on file.</p>
          )}
        </CardContent>
      </Card>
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
