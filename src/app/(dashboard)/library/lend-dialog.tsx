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
import { lendBookAction } from "@/features/library/actions";

export function LendDialog({
  trigger,
  books,
  students,
}: {
  trigger: ReactElement;
  books: { id: string; title: string }[];
  students: { id: string; first_name: string; last_name: string; student_code: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [bookId, setBookId] = useState("");
  const [studentId, setStudentId] = useState("");

  function onSubmit(formData: FormData) {
    formData.set("bookId", bookId);
    formData.set("studentId", studentId);

    startTransition(async () => {
      const result = await lendBookAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Loan recorded");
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
          setBookId("");
          setStudentId("");
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lend a book</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Book</Label>
            <Select value={bookId} onValueChange={(v) => setBookId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a book" />
              </SelectTrigger>
              <SelectContent>
                {books.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.title}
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
            <Label htmlFor="dueOn">Due date</Label>
            <Input id="dueOn" name="dueOn" type="date" className="w-40" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !bookId || !studentId}>
              {isPending ? "Saving..." : "Lend book"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
