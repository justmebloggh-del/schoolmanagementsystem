"use client";

import { useTransition } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export const SCHOOL_FILES_BUCKET = "school-files";
export const SCHOOL_FILE_MAX_BYTES = 20 * 1024 * 1024;

// Opens a private storage object via a short-lived signed URL. RLS on the
// bucket decides who may sign, so this is safe to render for anyone.
export function FileDownloadButton({
  bucket = SCHOOL_FILES_BUCKET,
  filePath,
  label = "Attachment",
}: {
  bucket?: string;
  filePath: string;
  label?: string;
}) {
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
            .from(bucket)
            .createSignedUrl(filePath, 60 * 60);
          if (error || !data?.signedUrl) {
            toast.error(error?.message ?? "Could not open the file");
            return;
          }
          window.open(data.signedUrl, "_blank", "noopener");
        })
      }
    >
      <Download className="h-3.5 w-3.5" /> {isPending ? "Opening..." : label}
    </Button>
  );
}

// Client-side upload to school-files; returns the stored path or null on
// failure (after showing a toast). Callers pass the path to a server action.
export async function uploadSchoolFile(schoolId: string, file: File): Promise<string | null> {
  if (file.size > SCHOOL_FILE_MAX_BYTES) {
    toast.error("Files are limited to 20 MB");
    return null;
  }
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.slice(0, 8) ?? "bin";
  const path = `${schoolId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(SCHOOL_FILES_BUCKET).upload(path, file);
  if (error) {
    toast.error(error.message);
    return null;
  }
  return path;
}
