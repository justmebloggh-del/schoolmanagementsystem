import { cn } from "@/lib/utils";

/** White card, 1px line border, a small gold marker beside the key figure. */
export function StatTile({ label, value, hint, className }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <div className={cn("rounded-xl border bg-card p-4", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-3xl font-semibold tabular-nums" data-tabular>
        <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-gold-500" />
        {value}
      </p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
