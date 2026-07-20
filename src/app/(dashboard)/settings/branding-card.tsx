"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { updateBrandingAction } from "@/features/branding/actions";

const LOGO_MAX_BYTES = 2 * 1024 * 1024;

export function BrandingCard({
  schoolId,
  currentLogoUrl,
  currentColor,
}: {
  schoolId: string;
  currentLogoUrl: string | null;
  currentColor: string;
}) {
  const [color, setColor] = useState(currentColor);
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const file = formData.get("logo") as File | null;

    startTransition(async () => {
      let logoUrl: string | undefined;

      if (file && file.size > 0) {
        if (!file.type.startsWith("image/")) {
          toast.error("The logo must be an image");
          return;
        }
        if (file.size > LOGO_MAX_BYTES) {
          toast.error("Logos are limited to 2 MB");
          return;
        }
        const supabase = createClient();
        const ext = file.name.split(".").pop()?.slice(0, 8) ?? "png";
        const path = `${schoolId}/logo-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("branding")
          .upload(path, file);
        if (uploadError) {
          toast.error(uploadError.message);
          return;
        }
        logoUrl = supabase.storage.from("branding").getPublicUrl(path).data.publicUrl;
      }

      const result = await updateBrandingAction({
        logoUrl,
        primaryColor: color !== currentColor ? color : undefined,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Branding updated across all portals");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          Your logo and accent color appear on the admin dashboard and on the
          student and staff portals. Only administrators can change this.
        </p>
        <form action={onSubmit} className="space-y-4">
          <div className="flex items-end gap-4">
            <div className="space-y-1.5">
              <Label>Current logo</Label>
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border bg-muted/40">
                {currentLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentLogoUrl}
                    alt="School logo"
                    className="h-14 w-14 object-contain"
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">None</span>
                )}
              </div>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="logo">Upload new logo</Label>
              <Input id="logo" name="logo" type="file" accept="image/*" />
              <p className="text-xs text-muted-foreground">PNG or SVG works best, up to 2 MB.</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="color">Accent color</Label>
            <div className="flex items-center gap-3">
              <input
                id="color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 w-14 cursor-pointer rounded-lg border border-input bg-transparent p-1"
              />
              <span className="font-mono text-sm text-muted-foreground">{color}</span>
            </div>
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save branding"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
