"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  confirmTotpEnrollmentAction,
  enrollTotpAction,
  unenrollFactorAction,
  type TotpFactorSummary,
} from "@/features/security/mfa-actions";

export function MfaCard({ factors }: { factors: TotpFactorSummary[] }) {
  const verifiedFactor = factors.find((f) => f.status === "verified");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" /> Two-factor authentication
        </CardTitle>
        <CardDescription>
          Require a code from an authenticator app in addition to your password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {verifiedFactor ? (
          <div className="flex items-center justify-between">
            <div>
              <Badge variant="default">Enabled</Badge>
              <p className="mt-1 text-xs text-muted-foreground">
                Enabled on {new Date(verifiedFactor.createdAt).toLocaleDateString()}
              </p>
            </div>
            <UnenrollButton factorId={verifiedFactor.id} />
          </div>
        ) : (
          <EnrollDialog />
        )}
      </CardContent>
    </Card>
  );
}

function EnrollDialog() {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [enrollment, setEnrollment] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState("");

  function startEnrollment() {
    startTransition(async () => {
      const result = await enrollTotpAction();
      if (result.error || !result.factorId || !result.qrCode || !result.secret) {
        toast.error(result.error ?? "Could not start enrollment");
        return;
      }
      setEnrollment({ factorId: result.factorId, qrCode: result.qrCode, secret: result.secret });
    });
  }

  function confirm() {
    if (!enrollment) return;
    startTransition(async () => {
      const result = await confirmTotpEnrollmentAction(enrollment.factorId, code);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Two-factor authentication enabled");
      setOpen(false);
      setEnrollment(null);
      setCode("");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && !enrollment) startEnrollment();
        if (!next) {
          setEnrollment(null);
          setCode("");
        }
      }}
    >
      <DialogTrigger render={<Button>Enable two-factor authentication</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set up two-factor authentication</DialogTitle>
        </DialogHeader>
        {enrollment ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Scan this with an authenticator app (Google Authenticator, Authy, 1Password),
              or enter the code manually.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG data URI from Supabase, not an optimizable asset */}
            <img src={enrollment.qrCode} alt="Authenticator QR code" className="mx-auto h-40 w-40" />
            <p className="break-all rounded-lg border bg-muted/40 p-2 text-center font-mono text-xs">
              {enrollment.secret}
            </p>
            <Input
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirm()}
            />
            <DialogFooter>
              <Button disabled={isPending || !code.trim()} onClick={confirm}>
                {isPending ? "Confirming..." : "Confirm"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {isPending ? "Preparing enrollment..." : "Starting..."}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function UnenrollButton({ factorId }: { factorId: string }) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline">Disable</Button>} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disable two-factor authentication?</AlertDialogTitle>
          <AlertDialogDescription>
            Your account will only require a password to sign in. You can re-enable it any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep it enabled</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await unenrollFactorAction(factorId);
                if (result?.error) toast.error(result.error);
                else {
                  toast.success("Two-factor authentication disabled");
                  setOpen(false);
                }
              })
            }
          >
            Disable
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
