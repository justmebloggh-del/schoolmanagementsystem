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
import { withdrawStudentAction } from "@/features/students/actions";

export function WithdrawButton({
  studentId,
  studentName,
}: {
  studentId: string;
  studentName: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline">Mark as withdrawn</Button>} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw {studentName}?</AlertDialogTitle>
          <AlertDialogDescription>
            This marks the student as withdrawn. Their record is kept, not deleted, and
            can be reversed later by editing the student.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() => {
              startTransition(async () => {
                try {
                  await withdrawStudentAction(studentId);
                  toast.success("Student marked as withdrawn");
                  setOpen(false);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed to withdraw student");
                }
              });
            }}
          >
            {isPending ? "Withdrawing..." : "Withdraw student"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
