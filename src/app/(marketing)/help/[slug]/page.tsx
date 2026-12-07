import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HELP_GUIDES } from "@/lib/marketing/help-guides";

export function generateStaticParams() {
  return HELP_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = HELP_GUIDES.find((x) => x.slug === slug);
  return { title: g ? g.title : "Help centre" };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = HELP_GUIDES.find((g) => g.slug === slug);
  if (!guide) notFound();
  return (
    <article className="mx-auto max-w-2xl px-6 py-20">
      <Link href="/help" className="text-sm text-muted-foreground hover:underline">← Help centre</Link>
      <h1 className="mt-4 text-3xl font-semibold">{guide.title}</h1>
      <p className="mt-2 text-muted-foreground">{guide.summary}</p>
      <ol className="mt-8 list-decimal space-y-3 pl-5">
        {guide.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </article>
  );
}
