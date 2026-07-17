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
import { deactivateStaffAction, reactivateStaffAction } from "@/features/staff/actions";

export function DeactivateButton({
  staffId,
  staffName,
  isDeactivated,
}: {
  staffId: string;
  staffName: string;
  isDeactivated: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (isDeactivated) {
    return (
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            try {
              await reactivateStaffAction(staffId);
              toast.success(`${staffName} reactivated`);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Failed");
            }
          })
        }
      >
        {isPending ? "Reactivating..." : "Reactivate"}
      </Button>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline">Deactivate</Button>} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate {staffName}?</AlertDialogTitle>
          <AlertDialogDescription>
            They&apos;ll lose access to this school&apos;s workspace immediately. Their
            record is kept, not deleted, and this can be reversed at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                try {
                  await deactivateStaffAction(staffId);
                  toast.success(`${staffName} deactivated`);
                  setOpen(false);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed");
                }
              })
            }
          >
            Deactivate
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
