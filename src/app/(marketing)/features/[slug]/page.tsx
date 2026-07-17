import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FEATURES_DATA,
  STATUS_LABEL,
  getFeatureBySlug,
  type FeatureStatus,
} from "@/lib/marketing/features-data";

const STATUS_BADGE_CLASS: Record<FeatureStatus, string> = {
  live: "bg-secondary/15 text-secondary",
  partial: "bg-accent/15 text-accent",
  planned: "bg-muted text-muted-foreground",
};

export function generateStaticParams() {
  return FEATURES_DATA.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);
  if (!feature) return {};
  return {
    title: feature.title,
    description: feature.tagline,
  };
}

export default async function FeatureDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);

  if (!feature) {
    notFound();
  }

  const otherFeatures = FEATURES_DATA.filter((f) => f.slug !== feature.slug).slice(0, 3);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        href="/#features"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to all features
      </Link>

      <div className="mt-6 flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <feature.icon className="h-7 w-7" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">{feature.title}</h1>
            <Badge className={STATUS_BADGE_CLASS[feature.status]} variant="secondary">
              {STATUS_LABEL[feature.status]}
            </Badge>
          </div>
          <p className="mt-2 text-lg text-muted-foreground">{feature.tagline}</p>
        </div>
      </div>

      {feature.statusNote && (
        <div className="mt-6 rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          {feature.statusNote}
        </div>
      )}

      <div className="mt-10">
        <h2 className="text-lg font-semibold">What&apos;s included</h2>
        <ul className="mt-4 space-y-3">
          {feature.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2.5 text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-10 flex flex-wrap gap-3 rounded-2xl border bg-muted/20 p-6">
        <div className="flex-1">
          <div className="font-semibold">
            {feature.status === "live"
              ? "Available in every Gaffer workspace today"
              : "Want this sooner? Tell us when you book a demo."}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Every plan starts with a 7-day free trial. No credit card required.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            nativeButton={false}
            render={
              <Link href="/sign-up">
                Start free trial <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/#contact">Book a demo</Link>}
          />
        </div>
      </div>

      <div className="mt-14">
        <h2 className="text-sm font-semibold text-muted-foreground">
          Explore other modules
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {otherFeatures.map((f) => (
            <Link
              key={f.slug}
              href={`/features/${f.slug}`}
              className="rounded-xl border p-4 text-sm font-medium transition-colors hover:border-primary hover:bg-primary/5"
            >
              <f.icon className="h-4 w-4 text-primary" />
              <div className="mt-2">{f.title}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
