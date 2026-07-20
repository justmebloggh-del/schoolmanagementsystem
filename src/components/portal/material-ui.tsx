"use client";

import { useState, useTransition, type ReactElement } from "react";
import { Trash2 } from "lucide-react";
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
import { uploadSchoolFile } from "@/components/files/file-buttons";
import { createMaterialAction, deleteMaterialAction } from "@/features/materials/actions";

export function UploadMaterialDialog({
  trigger,
  schoolId,
  classes,
  subjects,
}: {
  trigger: ReactElement;
  schoolId: string;
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const title = (formData.get("title") as string) ?? "";
    const file = formData.get("file") as File | null;
    if (!file || file.size === 0) {
      toast.error("Choose a file to upload");
      return;
    }

    startTransition(async () => {
      const path = await uploadSchoolFile(schoolId, file);
      if (!path) return;

      const result = await createMaterialAction({
        title,
        classId: classId && classId !== "__all__" ? classId : undefined,
        subjectId: subjectId && subjectId !== "__none__" ? subjectId : undefined,
        filePath: path,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Material shared");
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
          setClassId("");
          setSubjectId("");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share learning material</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="Week 6 lesson notes" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All classes</SelectItem>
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
            <Label htmlFor="file">File</Label>
            <Input id="file" name="file" type="file" required />
            <p className="text-xs text-muted-foreground">
              Up to 20 MB. Students in the chosen class can download it.
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Uploading..." : "Share material"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteMaterialButton({ materialId }: { materialId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          try {
            await deleteMaterialAction(materialId);
            toast.success("Material removed");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        })
      }
    >
      <Trash2 className="h-3.5 w-3.5" />
    </Button>
  );
}
