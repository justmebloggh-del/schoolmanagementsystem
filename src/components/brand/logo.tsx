import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Gaffer wordmark (green and gold, transparent). The artwork's green is dark, so in
 * dark mode it sits on a small white plate to stay readable.
 * `height` is the rendered height in px; width follows the 2197:716 artwork ratio.
 */
export function Logo({ height = 36, className, priority = false }: { height?: number; className?: string; priority?: boolean }) {
  const width = Math.round(height * (2197 / 716));
  return (
    <Image
      src="/images/gaffer-logo.webp"
      alt="Gaffer, smart school management"
      width={width}
      height={height}
      priority={priority}
      className={cn("w-auto dark:rounded-md dark:bg-white dark:px-1.5 dark:py-0.5", className)}
      style={{ height }}
    />
  );
}
