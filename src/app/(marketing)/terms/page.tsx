import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <p className="mt-4 text-muted-foreground">
        This page is a placeholder. Gaffer&apos;s Terms of Service — covering trial
        terms, subscription billing, data ownership, and acceptable use — will be
        finalized with legal counsel before this platform launches commercially.
      </p>
    </div>
  );
}
