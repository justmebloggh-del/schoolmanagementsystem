import { cn } from "@/lib/utils";

const HEIGHTS = { sm: 4, md: 8, lg: 24 } as const;

/**
 * Original, abstract woven-strip motif in kente green and gold: narrow bands
 * with small repeating squares, steps and diamonds. An abstract tribute, not a
 * reproduction of any named or sacred cloth. Decorative only (aria-hidden).
 * Never place behind text, tables, forms or charts.
 */
export function KenteStrip({
  size = "md",
  className,
  shimmer = false,
}: {
  size?: keyof typeof HEIGHTS;
  className?: string;
  /** Slow shimmer for the marketing hero only; off under prefers-reduced-motion. */
  shimmer?: boolean;
}) {
  const h = HEIGHTS[size];
  const id = `kente-${size}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      role="presentation"
      className={cn("block w-full", shimmer && "kente-shimmer", className)}
      height={h}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id={id} width={h * 6} height={h} patternUnits="userSpaceOnUse">
          {/* base band */}
          <rect width={h * 6} height={h} fill="var(--green-900)" />
          {/* gold bands */}
          <rect x="0" y="0" width={h * 2} height={h * 0.25} fill="var(--gold-500)" />
          <rect x="0" y={h * 0.75} width={h * 2} height={h * 0.25} fill="var(--gold-500)" />
          {/* step */}
          <path d={`M${h * 2} ${h} h${h * 0.5} v${-h * 0.5} h${h * 0.5} v${-h * 0.5} h${h * 0.5} v${h}z`} fill="var(--green-600)" />
          {/* diamond */}
          <path d={`M${h * 4.5} ${h * 0.5} l${h * 0.5} ${-h * 0.5} l${h * 0.5} ${h * 0.5} l${-h * 0.5} ${h * 0.5}z`} fill="var(--gold-400)" />
          {/* squares */}
          <rect x={h * 3.4} y={h * 0.375} width={h * 0.25} height={h * 0.25} fill="var(--gold-500)" />
          <rect x={h * 5.5} y={h * 0.375} width={h * 0.25} height={h * 0.25} fill="var(--green-500)" />
        </pattern>
      </defs>
      <rect width="100%" height={h} fill={`url(#${id})`} />
    </svg>
  );
}
