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
import { createClient } from "@/lib/supabase/client";
import { recordEbookAction } from "@/features/library/actions";
import { EBOOK_MAX_BYTES, EBOOKS_BUCKET } from "@/features/library/validations";

export function UploadEbookDialog({
  trigger,
  schoolId,
}: {
  trigger: ReactElement;
  schoolId: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const file = formData.get("file") as File | null;
    if (!file || file.size === 0) {
      toast.error("Choose a PDF to upload");
      return;
    }
    if (file.type !== "application/pdf") {
      toast.error("Only PDF files are supported");
      return;
    }
    if (file.size > EBOOK_MAX_BYTES) {
      toast.error("PDFs are limited to 50 MB");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const filePath = `${schoolId}/${crypto.randomUUID()}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from(EBOOKS_BUCKET)
        .upload(filePath, file, { contentType: "application/pdf" });

      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      formData.set("filePath", filePath);
      formData.set("fileSize", String(file.size));
      const result = await recordEbookAction({}, formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Soft book uploaded");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload soft book</DialogTitle>
        </DialogHeader>
        <form action={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="Physics Notes — Form 2"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="author">Author</Label>
            <Input id="author" name="author" placeholder="Optional" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">PDF file</Label>
            <Input id="file" name="file" type="file" accept="application/pdf" required />
            <p className="text-xs text-muted-foreground">Up to 50 MB.</p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Uploading..." : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
