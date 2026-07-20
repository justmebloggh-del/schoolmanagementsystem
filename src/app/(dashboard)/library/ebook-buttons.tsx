"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createClient } from "@/lib/supabase/client";
import { deleteEbookAction } from "@/features/library/actions";
import { EBOOKS_BUCKET } from "@/features/library/validations";

export function ViewEbookButton({ filePath }: { filePath: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const supabase = createClient();
          const { data, error } = await supabase.storage
            .from(EBOOKS_BUCKET)
            .createSignedUrl(filePath, 60 * 60);
          if (error || !data?.signedUrl) {
            toast.error(error?.message ?? "Could not open the file");
            return;
          }
          window.open(data.signedUrl, "_blank", "noopener");
        })
      }
    >
      <ExternalLink className="h-3.5 w-3.5" /> {isPending ? "Opening..." : "Read"}
    </Button>
  );
}

export function DeleteEbookButton({
  ebookId,
  title,
}: {
  ebookId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="ghost" size="icon-sm">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this soft book?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{title}&rdquo; and its PDF will be removed for everyone in your
            school.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                try {
                  await deleteEbookAction(ebookId);
                  toast.success("Soft book deleted");
                  setOpen(false);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed");
                }
              })
            }
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
