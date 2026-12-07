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
import { createSubjectAction, updateSubjectAction } from "@/features/subjects/actions";

const STAGES = [
  { value: "kg", label: "KG" },
  { value: "primary", label: "Primary" },
  { value: "jhs", label: "JHS" },
] as const;

export function SubjectFormDialog({
  trigger,
  subjectId,
  defaultValues,
  teachers,
}: {
  trigger: ReactElement;
  subjectId?: string;
  defaultValues?: {
    name: string;
    code: string | null;
    teacherId?: string | null;
    stages?: string[];
  };
  teachers: { id: string; full_name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [teacherId, setTeacherId] = useState(defaultValues?.teacherId ?? "");
  const [stages, setStages] = useState<string[]>(defaultValues?.stages ?? []);
  const isEdit = Boolean(subjectId);

  function toggleStage(value: string) {
    setStages((prev) => (prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value]));
  }

  function onSubmit(formData: FormData) {
    if (teacherId && teacherId !== "__unassigned__") {
      formData.set("teacherId", teacherId);
    }

    startTransition(async () => {
      const result = isEdit
        ? await updateSubjectAction(subjectId!, {}, formData)
        : await createSubjectAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Subject updated" : "Subject created");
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
          setTeacherId(defaultValues?.teacherId ?? "");
          setStages(defaultValues?.stages ?? []);
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit subject" : "New subject"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Subject name</Label>
            <Input
              id="name"
              name="name"
              placeholder="Mathematics"
              defaultValue={defaultValues?.name}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="code">Code</Label>
            <Input
              id="code"
              name="code"
              placeholder="MATH"
              defaultValue={defaultValues?.code ?? undefined}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Teacher</Label>
            <Select value={teacherId} onValueChange={(v) => setTeacherId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Stages taught</Label>
            <div className="flex gap-4">
              {STAGES.map((stage) => (
                <label key={stage.value} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    name="stages"
                    value={stage.value}
                    checked={stages.includes(stage.value)}
                    onChange={() => toggleStage(stage.value)}
                    className="h-4 w-4 rounded border-input"
                  />
                  {stage.label}
                </label>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Create subject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
