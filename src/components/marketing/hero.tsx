"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardMockup } from "./dashboard-mockup";

export function Hero() {
  return (
    <section data-surface="dark" className="relative overflow-hidden bg-green-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-1.5 rounded-full border border-green-700 bg-green-800 px-3 py-1 text-sm font-medium text-gold-400"
          >
            Built for Ghana. Ready for Africa.
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem] lg:leading-[1.05] text-white"
          >
            One platform for schools and colleges to manage the entire{" "}
            <span className="text-gold-400">student lifecycle</span>.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 max-w-xl text-lg text-green-100"
          >
            Create a school account, onboard staff, capture admissions, manage
            student records, monitor attendance, collect fees, generate report
            cards, and communicate with parents — all from one intelligent cloud
            platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Button
              size="lg"
              className="bg-gold-500 text-green-950 hover:bg-gold-400"
              nativeButton={false}
              render={
                <Link href="/sign-up">
                  Start 7-Day Free Trial <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
            <Button
              size="lg"
              variant="outline"
              className="border-green-100/40 bg-transparent text-white hover:bg-green-800 hover:text-white"
              nativeButton={false}
              render={
                <Link href="/contact">
                  <PhoneCall className="h-4 w-4" /> Book a Live Demo
                </Link>
              }
            />
          </motion.div>

          <p className="mt-4 text-sm text-green-100">
            No credit card required · Cancel anytime
          </p>
        </div>

        <DashboardMockup />
      </div>
    </section>
  );
}
