import type { ReactNode } from "react";
import { KenteStrip } from "./kente-strip";

/** Calm empty state: a short plain sentence, optional action, small kente detail. */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-12 text-center">
      <KenteStrip size="md" className="w-24 rounded-full" />
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
