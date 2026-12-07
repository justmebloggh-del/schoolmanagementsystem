"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export interface RecordField {
  name: string;
  label: string;
  type: "text" | "textarea" | "date" | "datetime-local" | "number" | "select";
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
}

export type FormAction = (formData: FormData) => Promise<{ error?: string }>;

/** Generic "fill a few fields and save" dialog driven by a server action. */
export function RecordDialog({
  title,
  triggerLabel,
  submitLabel = "Save",
  fields,
  action,
  successMessage = "Saved",
}: {
  title: string;
  triggerLabel: string;
  submitLabel?: string;
  fields: RecordField[];
  action: FormAction;
  successMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selects, setSelects] = useState<Record<string, string>>({});

  const missingSelect = fields.some((f) => f.type === "select" && f.required && !selects[f.name]);

  function onSubmit(formData: FormData) {
    for (const [k, v] of Object.entries(selects)) formData.set(k, v);
    startTransition(async () => {
      const result = await action(formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(successMessage);
        setOpen(false);
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSelects({});
      }}
    >
      <DialogTrigger render={<Button>{triggerLabel}</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          {fields.map((f) => (
            <div key={f.name} className="space-y-1.5">
              <Label htmlFor={f.name}>{f.label}</Label>
              {f.type === "select" ? (
                <Select value={selects[f.name] ?? ""} onValueChange={(v) => setSelects((s) => ({ ...s, [f.name]: v ?? "" }))}>
                  <SelectTrigger className="w-full" id={f.name}>
                    <SelectValue placeholder={f.placeholder ?? "Select"} />
                  </SelectTrigger>
                  <SelectContent>
                    {(f.options ?? []).map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : f.type === "textarea" ? (
                <Textarea id={f.name} name={f.name} placeholder={f.placeholder} required={f.required} />
              ) : (
                <Input
                  id={f.name}
                  name={f.name}
                  type={f.type}
                  step={f.type === "number" ? "0.01" : undefined}
                  placeholder={f.placeholder}
                  required={f.required}
                />
              )}
            </div>
          ))}
          <DialogFooter>
            <Button type="submit" disabled={isPending || missingSelect}>
              {isPending ? "Saving..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
