"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FEATURES_DATA } from "@/lib/marketing/features-data";

export function Features({ showHeading = true }: { showHeading?: boolean }) {
  return (
    <section id="features" className="py-20">
      <div className="mx-auto max-w-6xl px-6">
        {showHeading && (
          <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything your school runs on, in one platform
          </h2>
          <p className="mt-4 text-muted-foreground">
            Replace the notebooks, spreadsheets, and disconnected tools with modules
            built specifically for how Ghanaian schools operate.
          </p>
        </div>
        )}

        <div className={showHeading ? "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
          {FEATURES_DATA.map((feature, i) => (
            <motion.div
              key={feature.slug}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: (i % 3) * 0.05 }}
              className="group rounded-2xl border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{feature.tagline}</p>
              <Link
                href={`/features/${feature.slug}`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100"
              >
                Learn more <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
