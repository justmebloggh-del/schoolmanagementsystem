import { ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// Shown in place of portal content when the school's subscription has
// expired/paused/canceled. Students and teachers can't act on billing
// themselves, so this is a single, calm notice rather than per-page gates.
export function SubscriptionLockedNotice() {
  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <ShieldAlert className="h-8 w-8 text-muted-foreground" />
        <p className="font-medium">Your school&apos;s subscription is inactive</p>
        <p className="text-sm text-muted-foreground">
          Access is paused until your school administrator renews the
          subscription. Your data is safe and nothing has been deleted.
        </p>
      </CardContent>
    </Card>
  );
}

// Distinct from SubscriptionLockedNotice: this is Gaffer suspending the
// account (abuse/non-payment escalation), not a billing-status lapse.
// Shown wherever the billing-lock redirect is itself exempt (dashboard,
// billing, settings, support, portals) so the reason is visible immediately
// rather than only discoverable by stumbling into a non-exempt page.
export function PlatformSuspendedNotice({ reason }: { reason: string | null }) {
  return (
    <Card className="mx-auto max-w-md border-destructive/40 bg-destructive/5">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <ShieldAlert className="h-8 w-8 text-destructive" />
        <p className="font-medium">This account has been suspended by Gaffer</p>
        <p className="text-sm text-muted-foreground">
          {reason ?? "Contact support for details on why access was suspended and how to restore it."}
        </p>
      </CardContent>
    </Card>
  );
}
