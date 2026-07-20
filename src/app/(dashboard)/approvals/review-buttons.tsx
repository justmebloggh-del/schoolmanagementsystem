"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reviewLeaveAction } from "@/features/portal/actions";

export function ReviewLeaveButtons({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();

  function review(status: "approved" | "rejected") {
    startTransition(async () => {
      try {
        await reviewLeaveAction(requestId, status);
        toast.success(status === "approved" ? "Leave approved" : "Leave rejected");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed");
      }
    });
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={isPending} onClick={() => review("approved")}>
        Approve
      </Button>
      <Button size="sm" variant="outline" disabled={isPending} onClick={() => review("rejected")}>
        Reject
      </Button>
    </div>
  );
}
