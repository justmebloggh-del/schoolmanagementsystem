"use client";

import { useState, useTransition } from "react";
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
import { payExistingInvoiceAction, recordManualPaymentAction } from "@/features/billing/actions";

export function PayInvoiceDialog({
  invoiceId,
  total,
  providers,
}: {
  invoiceId: string;
  total: number;
  providers: { code: string; name: string; configured: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  const [providerCode, setProviderCode] = useState(providers[0]?.code ?? "manual");
  const [payerEmail, setPayerEmail] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      if (providerCode === "manual") {
        const result = await recordManualPaymentAction({
          invoiceId,
          amount: total,
          method: "bank_transfer",
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        if (result?.error) {
          toast.error(result.error);
        } else {
          toast.success("Payment recorded — subscription is active");
          setOpen(false);
        }
        return;
      }

      const result = await payExistingInvoiceAction({
        invoiceId,
        providerCode: providerCode as "paystack" | "flutterwave" | "hubtel",
        payerEmail: payerEmail.trim() || undefined,
      });
      if (result.error) {
        toast.error(result.error);
      } else if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      } else {
        toast.success(result.instructions ?? "Payment started");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm">Pay now</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pay invoice — {total}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Payment method</Label>
            <Select value={providerCode} onValueChange={(v) => setProviderCode(v ?? "manual")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {providers.map((p) => (
                  <SelectItem key={p.code} value={p.code}>
                    {p.name}
                    {!p.configured ? " (not yet configured)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {providerCode === "manual" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="reference">Reference (optional)</Label>
                <Input
                  id="reference"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Bank transfer reference"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="payerEmail">Receipt email (optional)</Label>
              <Input
                id="payerEmail"
                type="email"
                value={payerEmail}
                onChange={(e) => setPayerEmail(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button onClick={submit} disabled={isPending}>
              {isPending
                ? "Processing..."
                : providerCode === "manual"
                  ? "Record payment"
                  : "Continue to payment"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
