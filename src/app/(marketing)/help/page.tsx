import type { Metadata } from "next";
import Link from "next/link";
import { HELP_GUIDES } from "@/lib/marketing/help-guides";

export const metadata: Metadata = { title: "Help centre" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-3xl font-semibold">Help centre</h1>
      <p className="mt-3 text-muted-foreground">Short, step-by-step guides for the jobs you do most.</p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {HELP_GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/help/${g.slug}`} className="block rounded-lg border p-4 transition hover:border-primary">
              <h2 className="font-medium">{g.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{g.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
