"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setTermAttendanceTotalAction } from "@/features/attendance/actions";

export function TotalDaysForm({
  termId,
  classId,
  currentTotalDays,
  label,
}: {
  termId: string;
  classId?: string;
  currentTotalDays: number | null;
  label: string;
}) {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const totalDays = Number(formData.get("totalDays"));
    startTransition(async () => {
      const result = await setTermAttendanceTotalAction({ termId, classId, totalDays });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Total school days saved");
      }
    });
  }

  return (
    <form action={onSubmit} className="flex flex-wrap items-end gap-3">
      <div className="space-y-1.5">
        <Label htmlFor={`totalDays-${classId ?? "school"}`}>{label}</Label>
        <Input
          id={`totalDays-${classId ?? "school"}`}
          name="totalDays"
          type="number"
          min="1"
          defaultValue={currentTotalDays ?? undefined}
          required
          className="h-9 w-32"
        />
      </div>
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}
