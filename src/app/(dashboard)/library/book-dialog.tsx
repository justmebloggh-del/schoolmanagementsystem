"use client";

import { useState, useTransition, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createBookAction, updateBookAction } from "@/features/library/actions";

export function BookDialog({
  trigger,
  bookId,
  defaultValues,
}: {
  trigger: ReactElement;
  bookId?: string;
  defaultValues?: {
    title: string;
    author: string | null;
    isbn: string | null;
    copiesTotal: number;
  };
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isEdit = Boolean(bookId);

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = isEdit
        ? await updateBookAction(bookId!, {}, formData)
        : await createBookAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Book updated" : "Book added");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit book" : "Add book"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="Things Fall Apart"
              defaultValue={defaultValues?.title}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="author">Author</Label>
              <Input
                id="author"
                name="author"
                placeholder="Chinua Achebe"
                defaultValue={defaultValues?.author ?? undefined}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="isbn">ISBN</Label>
              <Input
                id="isbn"
                name="isbn"
                defaultValue={defaultValues?.isbn ?? undefined}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="copiesTotal">Total copies</Label>
            <Input
              id="copiesTotal"
              name="copiesTotal"
              type="number"
              min="0"
              defaultValue={defaultValues?.copiesTotal ?? 1}
              className="w-28"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Add book"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
