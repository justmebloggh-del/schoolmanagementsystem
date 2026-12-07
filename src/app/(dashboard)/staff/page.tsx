import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { StaffAccountDialog } from "@/components/provisioning/provisioning-ui";
import { StaffDirectory } from "@/components/staff/staff-directory";
import { TEACHING_ROLES } from "@/lib/roles";

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; group?: string }>;
}) {
  const { tab, group } = await searchParams;
  const teaching = group === "teaching";
  const activeTab = tab === "deactivated" ? "deactivated" : "active";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={teaching ? "Teachers" : "Staff"}
        description={teaching ? "Teaching staff, filtered from your staff directory." : "Everyone approved to work in your school's workspace."}
        actions={
          <StaffAccountDialog
            trigger={
              <Button>
                <UserPlus className="h-4 w-4" /> New Staff Account
              </Button>
            }
          />
        }
      />
      <StaffDirectory
        basePath="/staff"
        roleFilter={teaching ? TEACHING_ROLES : undefined}
        extraQuery={teaching ? "&group=teaching" : ""}
        activeTab={activeTab}
        emptyMessage={
          teaching
            ? activeTab === "active" ? "No teachers yet. They appear here once approved as a Teacher or Class Teacher." : "No deactivated teachers."
            : activeTab === "active"
            ? "No staff yet. Share your join code from Settings to invite them."
            : "No deactivated staff."
        }
      />
    </div>
  );
}
