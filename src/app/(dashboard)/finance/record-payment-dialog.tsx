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
import { recordFeePaymentAction } from "@/features/finance/actions";
import { paymentMethods } from "@/features/finance/validations";
import type { PaymentMethod } from "@/types/database";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  mobile_money: "Mobile Money",
  cheque: "Cheque",
  other: "Other",
};

export function RecordPaymentDialog({
  trigger,
  students,
  structures,
}: {
  trigger: ReactElement;
  students: { id: string; first_name: string; last_name: string; student_code: string }[];
  structures: { id: string; name: string; amount: number }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [studentId, setStudentId] = useState("");
  const [structureId, setStructureId] = useState("");
  const [method, setMethod] = useState<string>("cash");

  function onSubmit(formData: FormData) {
    formData.set("studentId", studentId);
    formData.set("method", method);
    if (structureId && structureId !== "__none__") {
      formData.set("feeStructureId", structureId);
    }

    startTransition(async () => {
      const result = await recordFeePaymentAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Payment recorded");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setStudentId("");
          setStructureId("");
          setMethod("cash");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.first_name} {s.last_name} ({s.student_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Fee structure</Label>
            <Select value={structureId} onValueChange={(v) => setStructureId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="None — ad-hoc payment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None — ad-hoc payment</SelectItem>
                {structures.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name} ({f.amount})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                min="0"
                step="0.01"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={method} onValueChange={(v) => setMethod(v ?? "cash")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((m) => (
                    <SelectItem key={m} value={m}>
                      {METHOD_LABEL[m]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="paidOn">Paid on</Label>
              <Input id="paidOn" name="paidOn" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reference">Reference</Label>
              <Input id="reference" name="reference" placeholder="Receipt no." />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !studentId}>
              {isPending ? "Saving..." : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
