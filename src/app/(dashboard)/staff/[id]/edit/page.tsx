import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/dashboard/page-header";
import { StaffForm } from "@/components/staff/staff-form";
import type { Role } from "@/types/database";

interface StaffForEdit {
  id: string;
  full_name: string;
  phone: string | null;
  role: Role;
  job_title: string | null;
  department: string | null;
  employment_date: string | null;
}

export default async function EditStaffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: staff } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, job_title, department, employment_date")
    .eq("id", id)
    .single<StaffForEdit>();

  if (!staff) {
    notFound();
  }

  // The owner's role can't be reassigned through this generic form (its
  // role options intentionally exclude school_owner/super_admin), so the
  // form would never validate for them. Ownership changes aren't handled
  // by this module yet.
  if (staff.role === "school_owner") {
    redirect(`/staff/${staff.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={`Edit ${staff.full_name}`} description="Update staff details and role." />
      <StaffForm
        staffId={staff.id}
        defaultValues={{
          fullName: staff.full_name,
          phone: staff.phone ?? "",
          role: staff.role,
          jobTitle: staff.job_title ?? "",
          department: staff.department ?? "",
          employmentDate: staff.employment_date ?? "",
        }}
      />
    </div>
  );
}
