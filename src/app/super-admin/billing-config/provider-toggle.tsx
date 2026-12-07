"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setPaymentProviderEnabledAction } from "@/features/super-admin/billing-catalog-actions";
import type { PaymentProviderCode } from "@/types/database";

export function ProviderToggle({ code, isEnabled }: { code: PaymentProviderCode; isEnabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      variant={isEnabled ? "destructive" : "outline"}
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await setPaymentProviderEnabledAction(code, !isEnabled);
          if (result?.error) toast.error(result.error);
          else toast.success(isEnabled ? "Provider disabled" : "Provider enabled");
        })
      }
    >
      {isPending ? "Saving..." : isEnabled ? "Disable" : "Enable"}
    </Button>
  );
}
