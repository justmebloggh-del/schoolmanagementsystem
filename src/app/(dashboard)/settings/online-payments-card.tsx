"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveOnlinePaymentSettingsAction } from "@/features/fee-payments/actions";

export function OnlinePaymentsCard({
  enabled,
  paystackSubaccountCode,
  hubtelPosId,
  platformHas,
}: {
  enabled: boolean;
  paystackSubaccountCode: string | null;
  hubtelPosId: string | null;
  platformHas: { paystack: boolean; hubtel: boolean };
}) {
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Online fee payments</CardTitle>
        <CardDescription>
          Let parents pay fees by mobile money or card. Money goes straight to your school&apos;s own Paystack or Hubtel account. Gaffer never holds it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          action={(fd) =>
            start(async () => {
              const r = await saveOnlinePaymentSettingsAction(fd);
              if (r.error) toast.error(r.error);
              else toast.success("Saved");
            })
          }
        >
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input type="checkbox" name="enabled" defaultChecked={enabled} className="h-5 w-5" />
            Turn on online payments for parents
          </label>
          <div className="space-y-1.5">
            <Label htmlFor="paystackSubaccountCode">Paystack subaccount code</Label>
            <Input id="paystackSubaccountCode" name="paystackSubaccountCode" defaultValue={paystackSubaccountCode ?? ""} placeholder="ACCT_xxxxxxxxxx" className="max-w-sm" />
            <p className="text-sm text-muted-foreground">
              {platformHas.paystack ? "Create a subaccount for your school in Paystack, then paste its code." : "Paystack is not switched on for this Gaffer installation yet."}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hubtelPosId">Hubtel POS ID</Label>
            <Input id="hubtelPosId" name="hubtelPosId" defaultValue={hubtelPosId ?? ""} placeholder="e.g. 2012345" className="max-w-sm" inputMode="numeric" />
            <p className="text-sm text-muted-foreground">
              {platformHas.hubtel ? "The POS ID of your school's own Hubtel merchant account." : "Hubtel is not switched on for this Gaffer installation yet."}
            </p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
