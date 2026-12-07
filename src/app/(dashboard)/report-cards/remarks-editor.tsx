"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveReportCardRemarkAction } from "@/features/report-cards/remarks-actions";

export function RemarksEditor({
  studentId,
  termId,
  conduct,
  classTeacherRemark,
  headRemark,
}: {
  studentId: string;
  termId: string;
  conduct: string | null;
  classTeacherRemark: string | null;
  headRemark: string | null;
}) {
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveReportCardRemarkAction({
        studentId,
        termId,
        conduct: (formData.get("conduct") as string) || undefined,
        classTeacherRemark: (formData.get("classTeacherRemark") as string) || undefined,
        headRemark: (formData.get("headRemark") as string) || undefined,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Remarks saved");
      }
    });
  }

  return (
    <form action={onSubmit} className="grid gap-3 print:hidden sm:grid-cols-3">
      <div className="space-y-1.5">
        <Label htmlFor="conduct">Conduct</Label>
        <Textarea id="conduct" name="conduct" defaultValue={conduct ?? undefined} rows={2} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="classTeacherRemark">Class teacher&apos;s remark</Label>
        <Textarea
          id="classTeacherRemark"
          name="classTeacherRemark"
          defaultValue={classTeacherRemark ?? undefined}
          rows={2}
          placeholder="Auto-filled from average until set"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="headRemark">Head&apos;s remark</Label>
        <Textarea
          id="headRemark"
          name="headRemark"
          defaultValue={headRemark ?? undefined}
          rows={2}
          placeholder="Auto-filled from average until set"
        />
      </div>
      <Button type="submit" size="sm" disabled={isPending} className="sm:col-span-3 sm:w-fit">
        {isPending ? "Saving..." : "Save remarks"}
      </Button>
    </form>
  );
}
