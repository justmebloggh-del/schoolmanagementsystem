"use client";

import { useState, useTransition, type ReactElement } from "react";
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
import {
  createAssignmentAction,
  updateAssignmentAction,
} from "@/features/assignments/actions";
import { uploadSchoolFile } from "@/components/files/file-buttons";

export function AssignmentFormDialog({
  trigger,
  assignmentId,
  defaultValues,
  classes,
  subjects,
  schoolId,
}: {
  trigger: ReactElement;
  assignmentId?: string;
  defaultValues?: {
    title: string;
    classId: string;
    subjectId: string | null;
    description: string | null;
    dueDate: string | null;
  };
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  schoolId: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [classId, setClassId] = useState(defaultValues?.classId ?? "");
  const [subjectId, setSubjectId] = useState(defaultValues?.subjectId ?? "");
  const isEdit = Boolean(assignmentId);

  function onSubmit(formData: FormData) {
    formData.set("classId", classId);
    if (subjectId && subjectId !== "__none__") {
      formData.set("subjectId", subjectId);
    }
    const file = formData.get("file") as File | null;
    formData.delete("file");

    startTransition(async () => {
      if (file && file.size > 0) {
        const path = await uploadSchoolFile(schoolId, file);
        if (!path) return;
        formData.set("attachmentPath", path);
      }
      const result = isEdit
        ? await updateAssignmentAction(assignmentId!, {}, formData)
        : await createAssignmentAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Assignment updated" : "Assignment created");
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
          setSubjectId(defaultValues?.subjectId ?? "");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit assignment" : "New assignment"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="Chapter 4 exercises"
              defaultValue={defaultValues?.title}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="What should students do?"
              defaultValue={defaultValues?.description ?? undefined}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dueDate">Due date</Label>
            <Input
              id="dueDate"
              name="dueDate"
              type="date"
              defaultValue={defaultValues?.dueDate ?? undefined}
              className="w-40"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Attachment (worksheet, notes...)</Label>
            <Input id="file" name="file" type="file" />
            <p className="text-xs text-muted-foreground">
              Optional, up to 20 MB. Students can download it.
              {isEdit ? " Uploading replaces the current attachment." : ""}
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Create assignment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
