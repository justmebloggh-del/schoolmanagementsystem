"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createPlanPriceAction,
  setPlanPriceActiveAction,
  updatePlanAction,
} from "@/features/super-admin/billing-catalog-actions";
import { billingCurrencies, billingCycles } from "@/features/billing/validations";
import type { BillingCurrency, BillingCycle } from "@/types/database";

interface Price {
  id: string;
  billing_cycle: BillingCycle;
  currency: BillingCurrency;
  amount: number;
  is_active: boolean;
}

export function PlanForm({
  planId,
  name,
  description,
  studentLimit,
  isActive,
  sortOrder,
  prices,
}: {
  planId: string;
  name: string;
  description: string | null;
  studentLimit: number | null;
  isActive: boolean;
  sortOrder: number;
  prices: Price[];
}) {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updatePlanAction({
        planId,
        name: formData.get("name"),
        description: formData.get("description") || undefined,
        studentLimit: formData.get("studentLimit") || undefined,
        isActive: formData.get("isActive") === "on",
        sortOrder: formData.get("sortOrder"),
      });
      if (result?.error) toast.error(result.error);
      else toast.success("Plan updated");
    });
  }

  function onAddPrice(formData: FormData) {
    startTransition(async () => {
      const result = await createPlanPriceAction({
        planId,
        billingCycle: formData.get("billingCycle"),
        currency: formData.get("currency"),
        amount: formData.get("amount"),
      });
      if (result?.error) toast.error(result.error);
      else toast.success("Price saved");
    });
  }

  return (
    <div className="space-y-4">
      <form action={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`name-${planId}`}>Name</Label>
          <Input id={`name-${planId}`} name="name" defaultValue={name} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`limit-${planId}`}>Student limit (blank = unlimited)</Label>
          <Input id={`limit-${planId}`} name="studentLimit" type="number" defaultValue={studentLimit ?? ""} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`desc-${planId}`}>Description</Label>
          <Textarea id={`desc-${planId}`} name="description" defaultValue={description ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`sort-${planId}`}>Sort order</Label>
          <Input id={`sort-${planId}`} name="sortOrder" type="number" defaultValue={sortOrder} />
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked={isActive} className="h-4 w-4" />
          Active (visible on checkout)
        </label>
        <div className="sm:col-span-2">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Saving..." : "Save plan"}
          </Button>
        </div>
      </form>

      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">Prices</p>
        <div className="space-y-1">
          {prices.map((p) => (
            <div key={p.id} className="flex items-center justify-between text-sm">
              <span className="capitalize">
                {p.billing_cycle} · {p.currency} · {p.amount}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await setPlanPriceActiveAction(p.id, !p.is_active);
                    if (result?.error) toast.error(result.error);
                  })
                }
              >
                {p.is_active ? "Disable" : "Enable"}
              </Button>
            </div>
          ))}
          {prices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No prices set yet.</p>
          ) : null}
        </div>
        <form action={onAddPrice} className="flex flex-wrap items-end gap-2 pt-2">
          <select name="billingCycle" defaultValue="monthly" className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm">
            {billingCycles.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select name="currency" defaultValue="GHS" className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm">
            {billingCurrencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Input name="amount" type="number" step="0.01" placeholder="Amount" className="w-28" required />
          <Button type="submit" size="sm" variant="outline" disabled={isPending}>
            Add / update price
          </Button>
        </form>
      </div>
    </div>
  );
}
