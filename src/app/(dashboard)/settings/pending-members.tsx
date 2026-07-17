"use client";

import { useTransition } from "react";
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
import { approveMemberAction, rejectMemberAction } from "@/features/school/actions";

interface PendingMember {
  id: string;
  full_name: string;
  role: string;
}

export function PendingMembers({ members }: { members: PendingMember[] }) {
  const [isPending, startTransition] = useTransition();

  if (members.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No pending requests.</p>;
  }

  return (
    <ul className="divide-y">
      {members.map((member) => (
        <li key={member.id} className="flex items-center justify-between py-3">
          <div>
            <div className="font-medium">{member.full_name}</div>
            <div className="text-sm capitalize text-muted-foreground">
              {member.role.replace(/_/g, " ")}
            </div>
          </div>
          <div className="flex gap-2">
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button size="sm" variant="outline" disabled={isPending}>
                    Decline
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Decline {member.full_name}&apos;s request?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes their pending join request. They would need
                    to request to join again with the school&apos;s code.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        try {
                          await rejectMemberAction(member.id);
                          toast.success("Request declined");
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : "Failed");
                        }
                      })
                    }
                  >
                    Decline request
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              size="sm"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    await approveMemberAction(member.id);
                    toast.success(`${member.full_name} approved`);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed");
                  }
                })
              }
            >
              Approve
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
