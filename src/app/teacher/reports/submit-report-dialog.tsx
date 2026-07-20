"use client";

import { useState, useTransition } from "react";
import { FilePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { submitStaffReportAction } from "@/features/portal/actions";
import { uploadSchoolFile } from "@/components/files/file-buttons";
import { staffReportTypes } from "@/features/portal/validations";
import type { StaffReportType } from "@/types/database";

const TYPE_LABEL: Record<StaffReportType, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  term: "Term",
  department: "Department",
  academic: "Academic",
  field_trip: "Field Trip",
  incident: "Incident",
};

export function SubmitReportDialog({ schoolId }: { schoolId: string }) {
  const [open, setOpen] = useState(false);
  const [reportType, setReportType] = useState<string>("weekly");
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    formData.set("reportType", reportType);
    const file = formData.get("file") as File | null;
    formData.delete("file");
    startTransition(async () => {
      if (file && file.size > 0) {
        const path = await uploadSchoolFile(schoolId, file);
        if (!path) return;
        formData.set("attachmentPath", path);
      }
      const result = await submitStaffReportAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Report submitted to administration");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setReportType("weekly");
      }}
    >
      <DialogTrigger
        render={
          <Button>
            <FilePlus className="h-4 w-4" /> Submit Report
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit a report</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={reportType} onValueChange={(v) => setReportType(v ?? "weekly")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {staffReportTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="Week 6 — Grade 7A" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="body">Report</Label>
            <Textarea
              id="body"
              name="body"
              placeholder="What happened, outcomes, anything needing attention..."
              className="min-h-32"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Attachment (optional)</Label>
            <Input id="file" name="file" type="file" />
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
