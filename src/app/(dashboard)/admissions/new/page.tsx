import { PageHeader } from "@/components/dashboard/page-header";
import { StaffApplicationForm } from "./staff-application-form";

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Log Application"
        description="Record a walk-in or paper application on behalf of a family."
      />
      <StaffApplicationForm />
    </div>
  );
}
