"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateBillingProfileAction } from "@/features/billing/actions";
import { billingCurrencies } from "@/features/billing/validations";

export function BillingProfileForm({
  defaultValues,
}: {
  defaultValues: {
    billingName: string | null;
    billingEmail: string | null;
    billingAddress: string | null;
    countryCode: string;
    taxId: string | null;
    currency: string;
  };
}) {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updateBillingProfileAction({}, formData);
      if (result?.error) toast.error(result.error);
      else toast.success("Billing details saved");
    });
  }

  return (
    <form action={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="billingName">Company / school name</Label>
          <Input id="billingName" name="billingName" defaultValue={defaultValues.billingName ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billingEmail">Billing email</Label>
          <Input
            id="billingEmail"
            name="billingEmail"
            type="email"
            defaultValue={defaultValues.billingEmail ?? ""}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="billingAddress">Billing address</Label>
        <Input id="billingAddress" name="billingAddress" defaultValue={defaultValues.billingAddress ?? ""} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="countryCode">Country code</Label>
          <Input
            id="countryCode"
            name="countryCode"
            maxLength={2}
            defaultValue={defaultValues.countryCode}
            placeholder="GH"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="taxId">Tax ID</Label>
          <Input id="taxId" name="taxId" defaultValue={defaultValues.taxId ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="currency">Currency</Label>
          <select
            id="currency"
            name="currency"
            defaultValue={defaultValues.currency}
            className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            {billingCurrencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save billing details"}
      </Button>
    </form>
  );
}
