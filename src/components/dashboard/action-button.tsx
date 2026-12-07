"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** One-click server action with a toast. `action` should already be bound to its target id. */
export function ActionButton({
  label,
  action,
  successMessage = "Done",
  variant = "outline",
  promptLabel,
}: {
  label: string;
  action: (extra?: string) => Promise<{ error?: string }>;
  successMessage?: string;
  variant?: "default" | "outline" | "destructive" | "secondary";
  /** When set, ask for text first (e.g. a rejection reason) and pass it to the action. */
  promptLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      disabled={pending}
      onClick={() => {
        let extra: string | undefined;
        if (promptLabel) {
          const v = window.prompt(promptLabel);
          if (!v || !v.trim()) return;
          extra = v.trim();
        }
        startTransition(async () => {
          const r = await action(extra);
          if (r?.error) toast.error(r.error);
          else toast.success(successMessage);
        });
      }}
    >
      {pending ? "..." : label}
    </Button>
  );
}
