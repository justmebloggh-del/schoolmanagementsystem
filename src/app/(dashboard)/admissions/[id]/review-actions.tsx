"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { approveAdmissionAction, rejectAdmissionAction } from "@/features/admissions/actions";

function findMatchingClass(
  applyingForLevel: string | null,
  classes: { id: string; name: string; level: string | null }[],
) {
  if (!applyingForLevel) return "";
  const target = applyingForLevel.trim().toLowerCase();
  const match = classes.find(
    (c) => c.level?.trim().toLowerCase() === target || c.name.trim().toLowerCase() === target,
  );
  return match?.id ?? "";
}

export function ReviewActions({
  admissionId,
  applicantName,
  applyingForLevel,
  classes,
}: {
  admissionId: string;
  applicantName: string;
  applyingForLevel: string | null;
  classes: { id: string; name: string; level: string | null }[];
}) {
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [classId, setClassId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const matchedClassId = findMatchingClass(applyingForLevel, classes);

  return (
    <div className="flex gap-2">
      <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <AlertDialogTrigger render={<Button variant="outline">Reject</Button>} />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {applicantName}&apos;s application?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. You can optionally give a reason — it&apos;s kept
              on the application record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="No space in the requested class this term"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    await rejectAdmissionAction(admissionId, reason);
                    toast.success("Application rejected");
                    setRejectOpen(false);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed");
                  }
                })
              }
            >
              Reject application
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={approveOpen}
        onOpenChange={(open) => {
          setApproveOpen(open);
          if (open) setClassId(matchedClassId);
        }}
      >
        <AlertDialogTrigger render={<Button>Approve</Button>} />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve {applicantName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This creates a real student record, generates a student ID, and links
              the guardian automatically.
              {matchedClassId
                ? " We've matched their requested level to an existing class below — change it if that's wrong."
                : " No existing class matches their requested level, so pick one or leave unassigned."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={classId} onValueChange={(value) => setClassId(value ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Leave unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const studentId = await approveAdmissionAction(
                      admissionId,
                      classId && classId !== "__unassigned__" ? classId : undefined,
                    );
                    toast.success(`${applicantName} admitted`);
                    router.push(`/students/${studentId}`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to approve");
                  }
                })
              }
            >
              {isPending ? "Approving..." : "Approve & create student"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
