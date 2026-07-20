import { PageHeader } from "@/components/dashboard/page-header";
import { MyLeaveRequests } from "@/components/portal/leave-list";
import { RequestLeaveDialog } from "@/components/portal/leave-request-ui";

export default function TeacherLeavePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave"
        description="Request time off and track approval by the administration."
        actions={<RequestLeaveDialog />}
      />
      <MyLeaveRequests />
    </div>
  );
}
