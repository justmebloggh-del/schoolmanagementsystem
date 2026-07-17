import { PageHeader } from "@/components/dashboard/page-header";
import { StaffDirectory } from "@/components/staff/staff-directory";

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = tab === "deactivated" ? "deactivated" : "active";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Staff"
        description="Everyone approved to work in your school's workspace."
      />
      <StaffDirectory
        basePath="/staff"
        activeTab={activeTab}
        emptyMessage={
          activeTab === "active"
            ? "No staff yet. Share your join code from Settings to invite them."
            : "No deactivated staff."
        }
      />
    </div>
  );
}
