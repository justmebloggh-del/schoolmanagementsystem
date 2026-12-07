"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  cancelSubscriptionAction,
  pauseSubscriptionAction,
  reactivatePausedSubscriptionAction,
  undoCancelSubscriptionAction,
} from "@/features/billing/actions";

export function CancelSubscriptionButton({ cancelAtPeriodEnd }: { cancelAtPeriodEnd: boolean }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (cancelAtPeriodEnd) {
    return (
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await undoCancelSubscriptionAction();
            if (result?.error) toast.error(result.error);
            else toast.success("Cancellation undone");
          })
        }
      >
        {isPending ? "Saving..." : "Undo cancellation"}
      </Button>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline">Cancel subscription</Button>} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel at end of billing period?</AlertDialogTitle>
          <AlertDialogDescription>
            You&apos;ll keep full access until your current period ends — nothing is
            lost immediately, and you can undo this any time before then.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep subscription</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await cancelSubscriptionAction();
                if (result?.error) toast.error(result.error);
                else {
                  toast.success("Cancellation scheduled");
                  setOpen(false);
                }
              })
            }
          >
            Cancel at period end
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PauseSubscriptionButton() {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await pauseSubscriptionAction();
          if (result?.error) toast.error(result.error);
          else toast.success("Subscription paused");
        })
      }
    >
      {isPending ? "Saving..." : "Pause subscription"}
    </Button>
  );
}

export function ReactivateSubscriptionButton() {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await reactivatePausedSubscriptionAction();
          if (result?.error) toast.error(result.error);
          else toast.success("Subscription reactivated");
        })
      }
    >
      {isPending ? "Saving..." : "Reactivate"}
    </Button>
  );
}
