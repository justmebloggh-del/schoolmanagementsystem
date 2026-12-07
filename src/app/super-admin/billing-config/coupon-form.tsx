"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCouponAction, setCouponActiveAction } from "@/features/super-admin/billing-catalog-actions";
import { billingCurrencies, planCodes } from "@/features/billing/validations";

export function CreateCouponForm() {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createCouponAction({
        code: formData.get("code"),
        type: formData.get("type"),
        value: formData.get("value"),
        currency: formData.get("currency") || undefined,
        appliesToPlanCode: formData.get("appliesToPlanCode") || undefined,
        maxRedemptions: formData.get("maxRedemptions") || undefined,
        validUntil: formData.get("validUntil") || undefined,
      });
      if (result?.error) toast.error(result.error);
      else toast.success("Coupon created");
    });
  }

  return (
    <form action={onSubmit} className="grid gap-3 sm:grid-cols-3">
      <div className="space-y-1.5">
        <Label htmlFor="coupon-code">Code</Label>
        <Input id="coupon-code" name="code" placeholder="WELCOME10" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-type">Type</Label>
        <select id="coupon-type" name="type" defaultValue="percent" className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm">
          <option value="percent">Percent off</option>
          <option value="fixed">Fixed amount off</option>
          <option value="free_months">Free months</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-value">Value</Label>
        <Input id="coupon-value" name="value" type="number" step="0.01" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-currency">Currency (fixed only)</Label>
        <select id="coupon-currency" name="currency" defaultValue="" className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm">
          <option value="">—</option>
          {billingCurrencies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-plan">Restrict to plan</Label>
        <select id="coupon-plan" name="appliesToPlanCode" defaultValue="" className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm">
          <option value="">Any plan</option>
          {planCodes.map((c) => (
            <option key={c} value={c} className="capitalize">
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-max">Max redemptions</Label>
        <Input id="coupon-max" name="maxRedemptions" type="number" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="coupon-until">Valid until</Label>
        <Input id="coupon-until" name="validUntil" type="date" />
      </div>
      <div className="flex items-end sm:col-span-3">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Creating..." : "Create coupon"}
        </Button>
      </div>
    </form>
  );
}

export function ToggleCouponButton({ couponId, isActive }: { couponId: string; isActive: boolean }) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await setCouponActiveAction(couponId, !isActive);
          if (result?.error) toast.error(result.error);
        })
      }
    >
      {isActive ? "Deactivate" : "Activate"}
    </Button>
  );
}
