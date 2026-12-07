import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { KenteStrip } from "./kente-strip";

type Ratio = "4/3" | "16/9" | "3/2" | "1/1";

/**
 * Photo with a designed placeholder. When `src` is missing it shows a soft
 * green block, a kente strip, and the written description of the intended
 * photo, so no empty grey boxes ship. `alt` doubles as that description;
 * pass alt="" with `decorative` for purely decorative images.
 */
export function AppImage({
  src,
  alt,
  ratio = "3/2",
  decorative = false,
  className,
  ...rest
}: Omit<ImageProps, "src" | "alt" | "fill"> & {
  src?: ImageProps["src"] | null;
  alt: string;
  ratio?: Ratio;
  decorative?: boolean;
}) {
  const ratioClass = { "4/3": "aspect-[4/3]", "16/9": "aspect-[16/9]", "3/2": "aspect-[3/2]", "1/1": "aspect-square" }[ratio];
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-green-100", ratioClass, className)}>
      {src ? (
        <Image src={src} alt={decorative ? "" : alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" {...rest} />
      ) : (
        <div
          role={decorative ? "presentation" : "img"}
          aria-label={decorative ? undefined : `Photo to come: ${alt}`}
          className="flex h-full flex-col justify-end p-4"
        >
          <p className="max-w-prose text-sm text-green-800">Photo to come: {alt}</p>
        </div>
      )}
      <KenteStrip size="md" className="absolute inset-x-0 bottom-0" />
    </div>
  );
}
