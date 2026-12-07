"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { generateBackupCodesAction } from "@/features/security/mfa-actions";

export function BackupCodesCard({ remaining }: { remaining: number }) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);

  function generate() {
    startTransition(async () => {
      const result = await generateBackupCodesAction();
      if (result.error || !result.codes) {
        toast.error(result.error ?? "Could not generate backup codes");
        return;
      }
      setCodes(result.codes);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4" /> Backup codes
        </CardTitle>
        <CardDescription>
          Use a backup code to sign in if you lose access to your authenticator app.{" "}
          {remaining > 0 ? `${remaining} unused code${remaining === 1 ? "" : "s"} remaining.` : "None generated yet."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setCodes(null);
          }}
        >
          <AlertDialogTrigger
            render={<Button variant="outline">{remaining > 0 ? "Regenerate codes" : "Generate backup codes"}</Button>}
          />
          <AlertDialogContent>
            {codes ? (
              <div className="space-y-3">
                <AlertDialogHeader>
                  <AlertDialogTitle>Save these codes now</AlertDialogTitle>
                  <AlertDialogDescription>
                    Each code works once. They won&apos;t be shown again — store them somewhere safe.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-3 font-mono text-sm">
                  {codes.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(codes.join("\n"));
                      toast.success("Copied to clipboard");
                    }}
                  >
                    Copy
                  </Button>
                </div>
                <AlertDialogFooter>
                  <AlertDialogAction onClick={() => setOpen(false)}>Done</AlertDialogAction>
                </AlertDialogFooter>
              </div>
            ) : (
              <>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {remaining > 0 ? "Regenerate backup codes?" : "Generate backup codes?"}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {remaining > 0
                      ? "Your existing codes will stop working immediately."
                      : "You'll get 10 one-time-use codes to store somewhere safe."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                  <AlertDialogAction disabled={isPending} onClick={generate}>
                    {isPending ? "Generating..." : "Generate"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </>
            )}
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
