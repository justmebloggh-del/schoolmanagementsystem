import type { ReactNode } from "react";

/** Top band shared by every inner marketing page. */
export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section data-surface="dark" className="bg-green-900 text-white">
      <div className="mx-auto max-w-6xl px-6 py-14 sm:py-16">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-gold-400">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl">{title}</h1>
        {children && <p className="mt-4 max-w-2xl text-lg text-green-100">{children}</p>}
      </div>
    </section>
  );
}
