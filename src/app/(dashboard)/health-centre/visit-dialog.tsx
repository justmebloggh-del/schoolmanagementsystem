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
import { recordVisitAction } from "@/features/health/actions";

export function VisitDialog({
  trigger,
  students,
}: {
  trigger: ReactElement;
  students: { id: string; first_name: string; last_name: string; student_code: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [studentId, setStudentId] = useState("");

  function onSubmit(formData: FormData) {
    formData.set("studentId", studentId);

    startTransition(async () => {
      const result = await recordVisitAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Visit recorded");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setStudentId("");
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record visit</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.first_name} {s.last_name} ({s.student_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="visitDate">Visit date</Label>
            <Input id="visitDate" name="visitDate" type="date" className="w-40" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="complaint">Complaint</Label>
            <Input
              id="complaint"
              name="complaint"
              placeholder="Headache, fever..."
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="treatment">Treatment</Label>
            <Input id="treatment" name="treatment" placeholder="Paracetamol, rest..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" placeholder="Anything else worth noting" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !studentId}>
              {isPending ? "Saving..." : "Record visit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
