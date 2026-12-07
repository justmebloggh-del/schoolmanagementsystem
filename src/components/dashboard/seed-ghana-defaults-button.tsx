"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { seedGhanaDefaultsAction } from "@/features/ghana-defaults/actions";

export function SeedGhanaDefaultsButton() {
  const [isPending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const result = await seedGhanaDefaultsAction();
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Ghana default classes and subjects added");
      }
    });
  }

  return (
    <Button type="button" variant="outline" onClick={onClick} disabled={isPending}>
      <Sparkles className="h-4 w-4" /> {isPending ? "Adding..." : "Seed Ghana defaults"}
    </Button>
  );
}
