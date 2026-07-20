"use client";

import { useState, useTransition } from "react";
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
import { submitAssignmentAction } from "@/features/portal/actions";
import { SUBMISSIONS_BUCKET } from "@/features/portal/validations";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export function SubmitAssignmentDialog({
  assignmentId,
  assignmentTitle,
  schoolId,
  studentId,
  resubmit,
}: {
  assignmentId: string;
  assignmentTitle: string;
  schoolId: string;
  studentId: string;
  resubmit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const content = (formData.get("content") as string) ?? "";
    const file = formData.get("file") as File | null;

    if (!content.trim() && (!file || file.size === 0)) {
      toast.error("Write an answer or attach a file");
      return;
    }
    if (file && file.size > MAX_FILE_BYTES) {
      toast.error("Files are limited to 20 MB");
      return;
    }

    startTransition(async () => {
      let filePath: string | undefined;

      if (file && file.size > 0) {
        const supabase = createClient();
        const ext = file.name.split(".").pop()?.slice(0, 8) ?? "bin";
        filePath = `${schoolId}/${studentId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(SUBMISSIONS_BUCKET)
          .upload(filePath, file);
        if (uploadError) {
          toast.error(uploadError.message);
          return;
        }
      }

      const result = await submitAssignmentAction({
        assignmentId,
        content: content.trim() || undefined,
        filePath,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Assignment submitted");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant={resubmit ? "outline" : "default"}>
            {resubmit ? "Update submission" : "Submit work"}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit: {assignmentTitle}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="content">Your answer</Label>
            <Textarea
              id="content"
              name="content"
              placeholder="Type your answer, or attach a file below."
              className="min-h-28"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Attachment (optional)</Label>
            <Input id="file" name="file" type="file" />
            <p className="text-xs text-muted-foreground">Up to 20 MB.</p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
