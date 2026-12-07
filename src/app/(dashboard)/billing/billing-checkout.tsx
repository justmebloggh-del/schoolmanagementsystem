"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
} from "@/components/ui/dialog";
import { checkoutAction, previewCouponAction } from "@/features/billing/actions";
import { CYCLE_LABELS } from "@/features/billing/pricing-constants";
import type { BillingCycle, PlanCode } from "@/types/database";

interface PlanOption {
  code: PlanCode;
  name: string;
  description: string | null;
  studentLimit: number | null;
  features: string[];
  prices: Partial<Record<BillingCycle, number>>;
}

const CYCLES: BillingCycle[] = ["monthly", "quarterly", "biannual", "annual"];

export function BillingCheckout({
  plans,
  currency,
  currentPlanCode,
  providers,
}: {
  plans: PlanOption[];
  currency: string;
  currentPlanCode: PlanCode | null;
  providers: { code: string; name: string; configured: boolean }[];
}) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [dialogPlan, setDialogPlan] = useState<PlanOption | null>(null);
  const [coupon, setCoupon] = useState("");
  const [couponPreview, setCouponPreview] = useState<string | null>(null);
  const [providerCode, setProviderCode] = useState(providers[0]?.code ?? "manual");
  const [payerEmail, setPayerEmail] = useState("");
  const [isPending, startTransition] = useTransition();
  const [checkingCoupon, startCouponCheck] = useTransition();

  function checkCoupon() {
    if (!coupon.trim() || !dialogPlan) return;
    startCouponCheck(async () => {
      const result = await previewCouponAction(coupon.trim(), dialogPlan.code);
      if (result.error) {
        setCouponPreview(null);
        toast.error(result.error);
      } else {
        setCouponPreview(
          result.type === "percent"
            ? `${result.value}% off`
            : result.type === "fixed"
              ? `${result.value} ${currency} off`
              : `${result.value} free month(s)`,
        );
      }
    });
  }

  function submit() {
    if (!dialogPlan) return;
    startTransition(async () => {
      const result = await checkoutAction({
        planCode: dialogPlan.code,
        billingCycle: cycle,
        providerCode: providerCode as "manual" | "paystack" | "flutterwave" | "hubtel",
        couponCode: coupon.trim() || undefined,
        payerEmail: payerEmail.trim() || undefined,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
        return;
      }
      toast.success(
        result.instructions ?? "Plan updated. Your invoice is ready in the table below.",
      );
      setDialogPlan(null);
      setCoupon("");
      setCouponPreview(null);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label className="text-sm">Billing cycle</Label>
        <Select value={cycle} onValueChange={(v) => setCycle((v as BillingCycle) ?? "monthly")}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CYCLES.map((c) => (
              <SelectItem key={c} value={c}>
                {CYCLE_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const price = plan.prices[cycle];
          const isCurrent = plan.code === currentPlanCode;
          return (
            <Card key={plan.code} className={isCurrent ? "border-primary" : undefined}>
              <CardContent className="flex h-full flex-col gap-3 pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{plan.name}</h3>
                  {isCurrent ? <Badge>Current</Badge> : null}
                </div>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
                <p className="text-2xl font-semibold">
                  {price != null ? `${currency} ${price}` : "—"}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / {cycle}
                  </span>
                </p>
                <ul className="flex-1 space-y-1 text-sm text-muted-foreground">
                  {plan.features.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                  <li>
                    ·{" "}
                    {plan.studentLimit != null
                      ? `Up to ${plan.studentLimit} students`
                      : "Unlimited students"}
                  </li>
                </ul>
                <Button
                  variant={isCurrent ? "outline" : "default"}
                  disabled={price == null}
                  onClick={() => setDialogPlan(plan)}
                >
                  {isCurrent ? "Change billing cycle" : "Select plan"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogPlan != null} onOpenChange={(open) => !open && setDialogPlan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialogPlan?.name} — {CYCLE_LABELS[cycle]}
            </DialogTitle>
          </DialogHeader>
          {dialogPlan ? (
            <div className="space-y-3">
              <p className="text-2xl font-semibold">
                {currency} {dialogPlan.prices[cycle] ?? "—"}
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="coupon">Coupon code</Label>
                <div className="flex gap-2">
                  <Input
                    id="coupon"
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value);
                      setCouponPreview(null);
                    }}
                    placeholder="Optional"
                  />
                  <Button variant="outline" onClick={checkCoupon} disabled={checkingCoupon}>
                    Apply
                  </Button>
                </div>
                {couponPreview ? (
                  <p className="text-xs text-emerald-600">{couponPreview}</p>
                ) : null}
              </div>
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
              <div className="space-y-1.5">
                <Label htmlFor="payerEmail">Receipt email (optional)</Label>
                <Input
                  id="payerEmail"
                  type="email"
                  value={payerEmail}
                  onChange={(e) => setPayerEmail(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button onClick={submit} disabled={isPending}>
                  {isPending ? "Processing..." : "Continue to payment"}
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
