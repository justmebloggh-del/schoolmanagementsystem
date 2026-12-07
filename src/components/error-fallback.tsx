"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// Shared presentational body for every route-group error.tsx — each one is
// a thin wrapper so Next's per-segment error-boundary requirement is met
// without duplicating the UI four times.
export function ErrorFallback({
  error,
  retry,
  homeHref,
}: {
  error: Error & { digest?: string };
  retry: () => void;
  homeHref: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <Card className="max-w-md">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertTriangle className="h-8 w-8 text-destructive" />
          <p className="font-medium">Something went wrong</p>
          <p className="text-sm text-muted-foreground">
            This page hit an unexpected error. Your data is safe — try again, or head back and
            pick up where you left off.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-muted-foreground">Ref: {error.digest}</p>
          ) : null}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={retry}>
              Try again
            </Button>
            <Button nativeButton={false} render={<Link href={homeHref}>Go back</Link>} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
