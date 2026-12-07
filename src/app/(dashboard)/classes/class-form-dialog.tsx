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
import { createClassAction, updateClassAction } from "@/features/students/actions";
import { CLASS_LEVELS } from "@/lib/ghana";

export function ClassFormDialog({
  trigger,
  classId,
  defaultValues,
  teachers,
}: {
  trigger: ReactElement;
  classId?: string;
  defaultValues?: {
    name: string;
    level: string | null;
    stream: string | null;
    classTeacherId?: string | null;
  };
  teachers: { id: string; full_name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [classTeacherId, setClassTeacherId] = useState(defaultValues?.classTeacherId ?? "");
  const [level, setLevel] = useState(defaultValues?.level ?? "");
  const isEdit = Boolean(classId);

  function onSubmit(formData: FormData) {
    if (classTeacherId && classTeacherId !== "__unassigned__") {
      formData.set("classTeacherId", classTeacherId);
    }
    if (level) {
      formData.set("level", level);
    }

    startTransition(async () => {
      const result = isEdit
        ? await updateClassAction(classId!, {}, formData)
        : await createClassAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Class updated" : "Class created");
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
          setClassTeacherId(defaultValues?.classTeacherId ?? "");
          setLevel(defaultValues?.level ?? "");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit class" : "New class"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Class name</Label>
            <Input
              id="name"
              name="name"
              placeholder="JHS 2B"
              defaultValue={defaultValues?.name}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Level</Label>
              <Select value={level} onValueChange={(v) => setLevel(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  {CLASS_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl}>
                      {lvl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stream">Stream</Label>
              <Input
                id="stream"
                name="stream"
                placeholder="B"
                defaultValue={defaultValues?.stream ?? undefined}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Class teacher</Label>
            <Select value={classTeacherId} onValueChange={(v) => setClassTeacherId(v ?? "")}>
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
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Create class"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
