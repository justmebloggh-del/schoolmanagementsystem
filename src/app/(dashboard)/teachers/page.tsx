import { PageHeader } from "@/components/dashboard/page-header";
import { StaffDirectory } from "@/components/staff/staff-directory";
import { TEACHING_ROLES } from "@/lib/roles";

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = tab === "deactivated" ? "deactivated" : "active";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Teachers"
        description="Teaching staff — a filtered view of your full Staff directory."
      />
      <StaffDirectory
        basePath="/teachers"
        roleFilter={TEACHING_ROLES}
        activeTab={activeTab}
        emptyMessage={
          activeTab === "active"
            ? "No teachers yet. They'll appear here once approved with a Teacher or Class Teacher role."
            : "No deactivated teachers."
        }
      />
    </div>
  );
}
