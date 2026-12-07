"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminCancelSubscriptionAction,
  adminChangePlanAction,
  extendTrialAction,
  reactivateSchoolAction,
  suspendSchoolAction,
} from "@/features/super-admin/school-actions";
import {
  resetSchoolAdminPasswordAction,
  setSchoolAccountLockAction,
} from "@/features/super-admin/account-actions";
import { billingCycles, planCodes } from "@/features/billing/validations";
import type { BillingCycle, PlanCode, SubscriptionStatus } from "@/types/database";

interface SchoolManageDialogProps {
  schoolId: string;
  schoolName: string;
  isSuspended: boolean;
  subscriptionStatus: SubscriptionStatus | null;
  planCode: PlanCode | null;
  billingCycle: BillingCycle | null;
  ownerProfileId: string | null;
  ownerLocked: boolean;
}

export function SchoolManageDialog({
  schoolId,
  schoolName,
  isSuspended,
  subscriptionStatus,
  planCode,
  billingCycle,
  ownerProfileId,
  ownerLocked,
}: SchoolManageDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [trialDate, setTrialDate] = useState("");
  const [targetPlan, setTargetPlan] = useState<PlanCode>(planCode ?? "starter");
  const [targetCycle, setTargetCycle] = useState<BillingCycle>(billingCycle ?? "monthly");
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);

  function run(action: () => Promise<{ error?: string }>, successMessage: string) {
    startTransition(async () => {
      const result = await action();
      if (result?.error) toast.error(result.error);
      else toast.success(successMessage);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setCreds(null);
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Settings2 className="h-3.5 w-3.5" /> Manage
          </Button>
        }
      />
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{schoolName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Platform suspension</Label>
            {isSuspended ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => run(() => reactivateSchoolAction(schoolId), "School reactivated")}
              >
                Reactivate
              </Button>
            ) : (
              <div className="space-y-2">
                <Textarea
                  placeholder="Reason for suspension (shown to the school)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={isPending || !reason.trim()}
                  onClick={() =>
                    run(() => suspendSchoolAction(schoolId, reason), "School suspended")
                  }
                >
                  Suspend school
                </Button>
              </div>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Extend trial</Label>
            <div className="flex gap-2">
              <Input
                type="date"
                value={trialDate}
                onChange={(e) => setTrialDate(e.target.value)}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={isPending || !trialDate}
                onClick={() =>
                  run(
                    () => extendTrialAction(schoolId, new Date(trialDate).toISOString()),
                    "Trial extended",
                  )
                }
              >
                Extend
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Change plan</Label>
            <div className="flex flex-wrap gap-2">
              <Select value={targetPlan} onValueChange={(v) => v && setTargetPlan(v as PlanCode)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {planCodes.map((code) => (
                    <SelectItem key={code} value={code} className="capitalize">
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={targetCycle} onValueChange={(v) => v && setTargetCycle(v as BillingCycle)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {billingCycles.map((cycle) => (
                    <SelectItem key={cycle} value={cycle} className="capitalize">
                      {cycle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() =>
                  run(
                    () => adminChangePlanAction(schoolId, targetPlan, targetCycle),
                    "Plan changed",
                  )
                }
              >
                Apply
              </Button>
            </div>
          </div>

          {subscriptionStatus !== "canceled" ? (
            <>
              <Separator />
              <div className="space-y-2">
                <Label>Cancel subscription</Label>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    run(() => adminCancelSubscriptionAction(schoolId), "Subscription canceled")
                  }
                >
                  Cancel now
                </Button>
              </div>
            </>
          ) : null}

          {ownerProfileId ? (
            <>
              <Separator />
              <div className="space-y-2">
                <Label>School owner account</Label>
                {creds ? (
                  <div className="space-y-2 rounded-lg border bg-muted/40 p-3 font-mono text-sm">
                    <p>
                      <span className="text-muted-foreground">Username: </span>
                      {creds.email}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Password: </span>
                      {creds.password}
                    </p>
                    <p className="font-sans text-xs text-muted-foreground">
                      Share this once — it cannot be shown again.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await resetSchoolAdminPasswordAction(ownerProfileId);
                          if (result.error || !result.password) {
                            toast.error(result.error ?? "Failed to reset password");
                          } else {
                            setCreds({ email: result.email ?? "(unchanged)", password: result.password });
                          }
                        })
                      }
                    >
                      Reset password
                    </Button>
                    <Button
                      variant={ownerLocked ? "outline" : "destructive"}
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        run(
                          () => setSchoolAccountLockAction(ownerProfileId, !ownerLocked),
                          ownerLocked ? "Account unlocked" : "Account locked",
                        )
                      }
                    >
                      {ownerLocked ? "Unlock account" : "Lock account"}
                    </Button>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
