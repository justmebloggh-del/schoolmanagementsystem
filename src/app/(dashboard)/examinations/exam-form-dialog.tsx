"use client";

import { useState, useTransition, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { createExamAction, updateExamAction } from "@/features/examinations/actions";
import { uploadSchoolFile } from "@/components/files/file-buttons";
import { examTypes } from "@/features/examinations/validations";
import type { ExamType } from "@/types/database";

const TYPE_LABEL: Record<ExamType, string> = {
  quiz: "Quiz",
  test: "Test",
  midterm: "Midterm",
  final: "Final",
  other: "Other",
};

export function ExamFormDialog({
  trigger,
  examId,
  defaultValues,
  classes,
  schoolId,
}: {
  trigger: ReactElement;
  examId?: string;
  defaultValues?: {
    name: string;
    classId: string;
    examType: ExamType;
    term: string | null;
    examDate: string | null;
  };
  classes: { id: string; name: string }[];
  schoolId: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [classId, setClassId] = useState(defaultValues?.classId ?? "");
  const [examType, setExamType] = useState<string>(defaultValues?.examType ?? "other");
  const isEdit = Boolean(examId);

  function onSubmit(formData: FormData) {
    formData.set("classId", classId);
    formData.set("examType", examType);
    const file = formData.get("file") as File | null;
    formData.delete("file");

    startTransition(async () => {
      if (file && file.size > 0) {
        const path = await uploadSchoolFile(schoolId, file);
        if (!path) return;
        formData.set("attachmentPath", path);
      }
      const result = isEdit
        ? await updateExamAction(examId!, {}, formData)
        : await createExamAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Exam updated" : "Exam created");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setClassId(defaultValues?.classId ?? "");
          setExamType(defaultValues?.examType ?? "other");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit exam" : "New exam"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Exam name</Label>
            <Input
              id="name"
              name="name"
              placeholder="End of Term Exam"
              defaultValue={defaultValues?.name}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={examType} onValueChange={(v) => setExamType(v ?? "other")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {examTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="term">Term</Label>
              <Input
                id="term"
                name="term"
                placeholder="Term 1"
                defaultValue={defaultValues?.term ?? undefined}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="examDate">Date</Label>
              <Input
                id="examDate"
                name="examDate"
                type="date"
                defaultValue={defaultValues?.examDate ?? undefined}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Attachment (timetable, instructions...)</Label>
            <Input id="file" name="file" type="file" />
            <p className="text-xs text-muted-foreground">
              Optional, up to 20 MB. Visible to the class.
              {isEdit ? " Uploading replaces the current attachment." : ""}
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Create exam"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
