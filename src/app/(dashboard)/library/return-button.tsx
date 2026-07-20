"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { returnBookAction } from "@/features/library/actions";

export function ReturnButton({ loanId }: { loanId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          try {
            await returnBookAction(loanId);
            toast.success("Book returned");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        })
      }
    >
      {isPending ? "Saving..." : "Return"}
    </Button>
  );
}
