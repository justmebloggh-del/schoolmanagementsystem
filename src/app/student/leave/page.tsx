import { PageHeader } from "@/components/dashboard/page-header";
import { MyLeaveRequests } from "@/components/portal/leave-list";
import { RequestLeaveDialog } from "@/components/portal/leave-request-ui";

export default function StudentLeavePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Requests"
        description="Ask for permission to be away, and track approval."
        actions={<RequestLeaveDialog />}
      />
      <MyLeaveRequests />
    </div>
  );
}
