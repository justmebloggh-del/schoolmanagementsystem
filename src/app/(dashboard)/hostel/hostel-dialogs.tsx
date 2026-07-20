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
import { allocateStudentAction, createHostelAction } from "@/features/hostel/actions";
import { releaseAllocationAction } from "@/features/hostel/actions";

export function HostelDialog({ trigger }: { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createHostelAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Hostel created");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New hostel</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Hostel name</Label>
            <Input id="name" name="name" placeholder="Kilimanjaro Block" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input id="capacity" name="capacity" type="number" min="1" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wardenName">Warden</Label>
              <Input id="wardenName" name="wardenName" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Create hostel"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AllocateDialog({
  trigger,
  hostels,
  students,
}: {
  trigger: ReactElement;
  hostels: { id: string; name: string }[];
  students: { id: string; first_name: string; last_name: string; student_code: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [hostelId, setHostelId] = useState("");
  const [studentId, setStudentId] = useState("");

  function onSubmit(formData: FormData) {
    formData.set("hostelId", hostelId);
    formData.set("studentId", studentId);

    startTransition(async () => {
      const result = await allocateStudentAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Student allocated");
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
          setHostelId("");
          setStudentId("");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Allocate student</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Hostel</Label>
            <Select value={hostelId} onValueChange={(v) => setHostelId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a hostel" />
              </SelectTrigger>
              <SelectContent>
                {hostels.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
            <Label htmlFor="room">Room</Label>
            <Input id="room" name="room" placeholder="A-12" className="w-40" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !hostelId || !studentId}>
              {isPending ? "Saving..." : "Allocate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ReleaseButton({ allocationId }: { allocationId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          try {
            await releaseAllocationAction(allocationId);
            toast.success("Allocation released");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed");
          }
        })
      }
    >
      {isPending ? "Saving..." : "Release"}
    </Button>
  );
}
