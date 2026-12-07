"use client";

import { useTransition, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

const SIGNATURE_MAX_BYTES = 1024 * 1024;
const SIGNATURES_BUCKET = "signatures";

// Uploads to the public `signatures` bucket at a fixed, extension-less path
// (RLS in 0034_signatures.sql matches on this exact path), then hands the
// resulting public URL to the caller's server action to persist.
export function SignatureUpload({
  path,
  currentUrl,
  label,
  onUploaded,
}: {
  path: string;
  currentUrl: string | null;
  label: string;
  onUploaded: (url: string) => Promise<{ error?: string } | void>;
}) {
  const [isPending, startTransition] = useTransition();

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("The signature must be an image");
      return;
    }
    if (file.size > SIGNATURE_MAX_BYTES) {
      toast.error("Signatures are limited to 1 MB");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(SIGNATURES_BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      const publicUrl = supabase.storage.from(SIGNATURES_BUCKET).getPublicUrl(path).data.publicUrl;
      // Cache-bust: the path never changes on re-upload, so without this the
      // browser (and CDN) would keep showing the old cached image.
      const result = await onUploaded(`${publicUrl}?v=${Date.now()}`);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Signature saved");
      }
    });
  }

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-28 items-center justify-center rounded-lg border bg-muted/40">
          {currentUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={currentUrl} alt="" className="h-12 w-24 object-contain" />
          ) : (
            <span className="text-xs text-muted-foreground">None</span>
          )}
        </div>
        <Input type="file" accept="image/*" onChange={onChange} disabled={isPending} className="max-w-56" />
      </div>
    </div>
  );
}
