"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTaxRateAction, setTaxRateActiveAction } from "@/features/super-admin/billing-catalog-actions";

export function CreateTaxRateForm() {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createTaxRateAction({
        countryCode: formData.get("countryCode"),
        name: formData.get("name"),
        ratePercent: formData.get("ratePercent"),
        isInclusive: formData.get("isInclusive") === "on",
      });
      if (result?.error) toast.error(result.error);
      else toast.success("Tax rate created");
    });
  }

  return (
    <form action={onSubmit} className="grid gap-3 sm:grid-cols-4">
      <div className="space-y-1.5">
        <Label htmlFor="tax-country">Country code</Label>
        <Input id="tax-country" name="countryCode" maxLength={2} placeholder="GH" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-name">Name</Label>
        <Input id="tax-name" name="name" placeholder="VAT" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-rate">Rate %</Label>
        <Input id="tax-rate" name="ratePercent" type="number" step="0.01" required />
      </div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="isInclusive" className="h-4 w-4" />
        Inclusive
      </label>
      <div className="sm:col-span-4">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Creating..." : "Create tax rate"}
        </Button>
      </div>
    </form>
  );
}

export function ToggleTaxRateButton({ taxRateId, isActive }: { taxRateId: string; isActive: boolean }) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await setTaxRateActiveAction(taxRateId, !isActive);
          if (result?.error) toast.error(result.error);
        })
      }
    >
      {isActive ? "Deactivate" : "Activate"}
    </Button>
  );
}
