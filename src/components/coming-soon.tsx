import { Sparkles } from "lucide-react";

export function ComingSoon({ feature }: { feature: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-7 w-7" />
      </div>
      <div>
        <h2 className="text-lg font-semibold">{feature}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This module is coming soon. We&apos;ll let you know as soon as it&apos;s
          available for your school.
        </p>
      </div>
    </div>
  );
}
