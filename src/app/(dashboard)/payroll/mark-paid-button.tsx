"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markPayrollPaidAction } from "@/features/payroll/actions";

export function MarkPaidButton({ recordId }: { recordId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          try {
            await markPayrollPaidAction(recordId);
            toast.success("Marked as paid");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        })
      }
    >
      {isPending ? "Saving..." : "Mark paid"}
    </Button>
  );
}
