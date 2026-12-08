"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { checkFeePaymentAction, startFeePaymentAction } from "@/features/fee-payments/actions";
import type { FeeProvider } from "@/features/fee-payments/providers";

const LABEL: Record<FeeProvider, string> = { paystack: "Paystack (mobile money, card)", hubtel: "Hubtel (mobile money prompt)" };
const NETWORKS = [
  { value: "mtn-gh", label: "MTN Mobile Money" },
  { value: "vodafone-gh", label: "Telecel Cash" },
  { value: "tigo-gh", label: "AT Money" },
] as const;

export function PayForm({ studentId, balance, providers }: { studentId: string; balance: number; providers: FeeProvider[] }) {
  const [provider, setProvider] = useState<FeeProvider>(providers[0]);
  const [amount, setAmount] = useState(balance.toFixed(2));
  const [phone, setPhone] = useState("");
  const [network, setNetwork] = useState<(typeof NETWORKS)[number]["value"]>("mtn-gh");
  const [waiting, setWaiting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // After a mobile money prompt, ask the server to check with the provider every few seconds.
  useEffect(() => {
    if (!waiting) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      const r = await checkFeePaymentAction(waiting);
      if (r.status === "succeeded") {
        clearInterval(timer);
        setWaiting(null);
        toast.success("Payment received. Thank you.");
        window.location.reload();
      } else if (r.status === "failed") {
        clearInterval(timer);
        setWaiting(null);
        toast.error(r.reason);
      } else if (tries >= 24) {
        clearInterval(timer);
        setWaiting(null);
        setMessage("We have not heard back yet. If you approved the prompt, refresh this page in a minute.");
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [waiting]);

  function submit() {
    setMessage(null);
    start(async () => {
      const r = await startFeePaymentAction({ studentId, amount: Number(amount), provider, phone: provider === "hubtel" ? phone : undefined, network });
      if (r.error) {
        toast.error(r.error);
        return;
      }
      if (r.redirectUrl) {
        window.location.href = r.redirectUrl;
      } else if (r.reference) {
        setMessage(r.instructions ?? "Check your phone to approve the payment.");
        setWaiting(r.reference);
      }
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-4 rounded-xl border bg-card p-4"
    >
      <h2 className="text-lg font-semibold">Pay fees online</h2>
      <p className="text-sm text-muted-foreground">Your payment goes straight to the school&apos;s own account. Gaffer never holds the money.</p>

      {providers.length > 1 && (
        <div className="space-y-1.5">
          <Label htmlFor="provider">Pay with</Label>
          <Select value={provider} onValueChange={(v) => setProvider((v as FeeProvider) ?? providers[0])}>
            <SelectTrigger id="provider" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {providers.map((p) => (
                <SelectItem key={p} value={p}>
                  {LABEL[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="amount">Amount (GH₵)</Label>
        <Input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 max-w-48 tabular-nums" required />
        <p className="text-sm text-muted-foreground">You can pay part of the balance.</p>
      </div>

      {provider === "hubtel" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="network">Network</Label>
            <Select value={network} onValueChange={(v) => setNetwork((v as typeof network) ?? "mtn-gh")}>
              <SelectTrigger id="network" className="w-full max-w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NETWORKS.map((n) => (
                  <SelectItem key={n.value} value={n.value}>
                    {n.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Mobile money number</Label>
            <Input id="phone" inputMode="tel" placeholder="024 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 max-w-72" required />
          </div>
        </>
      )}

      {message && (
        <p role="status" className="rounded-lg bg-gold-50 p-3 text-sm text-gold-700">
          {message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending || !!waiting} className="min-h-12">
        {pending ? "Starting..." : waiting ? "Waiting for approval..." : "Pay now"}
      </Button>
    </form>
  );
}
