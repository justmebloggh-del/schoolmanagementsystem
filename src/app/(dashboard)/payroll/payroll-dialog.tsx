"use client";

import { useState, useTransition, type ReactElement } from "react";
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createPayrollRecordAction } from "@/features/payroll/actions";

export function PayrollDialog({
  trigger,
  staff,
  defaultPeriod,
}: {
  trigger: ReactElement;
  staff: { id: string; full_name: string }[];
  defaultPeriod: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [profileId, setProfileId] = useState("");

  function onSubmit(formData: FormData) {
    formData.set("profileId", profileId);

    startTransition(async () => {
      const result = await createPayrollRecordAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Payroll record added");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setProfileId("");
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New payroll record</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Staff member</Label>
            <Select value={profileId} onValueChange={(v) => setProfileId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select staff" />
              </SelectTrigger>
              <SelectContent>
                {staff.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="period">Period</Label>
              <Input
                id="period"
                name="period"
                type="month"
                defaultValue={defaultPeriod}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="baseSalary">Base salary</Label>
              <Input
                id="baseSalary"
                name="baseSalary"
                type="number"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="allowances">Allowances</Label>
              <Input
                id="allowances"
                name="allowances"
                type="number"
                min="0"
                step="0.01"
                defaultValue="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deductions">Deductions</Label>
              <Input
                id="deductions"
                name="deductions"
                type="number"
                min="0"
                step="0.01"
                defaultValue="0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !profileId}>
              {isPending ? "Saving..." : "Add record"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
