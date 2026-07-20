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
import {
  createInventoryItemAction,
  updateInventoryItemAction,
} from "@/features/inventory/actions";

export function ItemDialog({
  trigger,
  itemId,
  defaultValues,
}: {
  trigger: ReactElement;
  itemId?: string;
  defaultValues?: {
    name: string;
    category: string | null;
    quantity: number;
    unit: string | null;
    location: string | null;
  };
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isEdit = Boolean(itemId);

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = isEdit
        ? await updateInventoryItemAction(itemId!, {}, formData)
        : await createInventoryItemAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(isEdit ? "Item updated" : "Item added");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit item" : "Add item"}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name">Item name</Label>
            <Input
              id="name"
              name="name"
              placeholder="Desks"
              defaultValue={defaultValues?.name}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                name="category"
                placeholder="Furniture"
                defaultValue={defaultValues?.category ?? undefined}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                placeholder="Main store"
                defaultValue={defaultValues?.location ?? undefined}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                step="1"
                defaultValue={defaultValues?.quantity ?? 0}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unit">Unit</Label>
              <Input
                id="unit"
                name="unit"
                placeholder="pcs"
                defaultValue={defaultValues?.unit ?? undefined}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
