"use client";

import { useState, useTransition } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { gradeSubmissionAction } from "@/features/portal/actions";
import { SUBMISSIONS_BUCKET } from "@/features/portal/validations";

export function DownloadSubmissionButton({ filePath }: { filePath: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const supabase = createClient();
          const { data, error } = await supabase.storage
            .from(SUBMISSIONS_BUCKET)
            .createSignedUrl(filePath, 60 * 60);
          if (error || !data?.signedUrl) {
            toast.error(error?.message ?? "Could not open the file");
            return;
          }
          window.open(data.signedUrl, "_blank", "noopener");
        })
      }
    >
      <Download className="h-3.5 w-3.5" /> {isPending ? "Opening..." : "Attachment"}
    </Button>
  );
}

export function GradeDialog({
  submissionId,
  studentName,
  defaultGrade,
  defaultMaxGrade,
  defaultFeedback,
}: {
  submissionId: string;
  studentName: string;
  defaultGrade: number | null;
  defaultMaxGrade: number;
  defaultFeedback: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isRegrade = defaultGrade != null;

  function onSubmit(formData: FormData) {
    const grade = Number(formData.get("grade"));
    const maxGrade = Number(formData.get("maxGrade"));
    const feedback = (formData.get("feedback") as string) ?? "";

    if (Number.isNaN(grade) || Number.isNaN(maxGrade)) {
      toast.error("Grade must be a number");
      return;
    }

    startTransition(async () => {
      const result = await gradeSubmissionAction({
        submissionId,
        grade,
        maxGrade,
        feedback: feedback.trim() || undefined,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Grade saved — visible in the student portal");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant={isRegrade ? "outline" : "default"}>
            {isRegrade ? "Edit grade" : "Grade"}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grade {studentName}&apos;s work</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="grade">Grade</Label>
              <Input
                id="grade"
                name="grade"
                type="number"
                min="0"
                step="0.5"
                defaultValue={defaultGrade ?? undefined}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxGrade">Out of</Label>
              <Input
                id="maxGrade"
                name="maxGrade"
                type="number"
                min="1"
                step="0.5"
                defaultValue={defaultMaxGrade}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="feedback">Feedback</Label>
            <Textarea
              id="feedback"
              name="feedback"
              placeholder="What went well, what to improve..."
              defaultValue={defaultFeedback ?? undefined}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save grade"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
