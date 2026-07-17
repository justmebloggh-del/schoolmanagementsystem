"use client";

import { motion } from "framer-motion";
import { Bell, CalendarDays, TrendingUp, Users } from "lucide-react";

const BARS = [40, 65, 50, 80, 60, 90, 70];

export function DashboardMockup() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="rounded-2xl border bg-card p-5 shadow-xl ring-1 ring-foreground/5"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
            <div className="h-2.5 w-2.5 rounded-full bg-accent/60" />
            <div className="h-2.5 w-2.5 rounded-full bg-secondary/60" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            Aburi Presby Basic School
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-primary/5 p-3">
            <div className="text-xs text-muted-foreground">Students</div>
            <div className="text-xl font-semibold text-primary">1,248</div>
          </div>
          <div className="rounded-lg bg-secondary/5 p-3">
            <div className="text-xs text-muted-foreground">Attendance today</div>
            <div className="text-xl font-semibold text-secondary">96%</div>
          </div>
        </div>

        <div className="mt-4 rounded-lg border p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Fee collection
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-secondary" />
          </div>
          <div className="flex h-16 items-end gap-1.5">
            {BARS.map((height, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ duration: 0.6, delay: 0.1 * i }}
                className="flex-1 rounded-sm bg-gradient-to-t from-primary to-primary/40"
              />
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="absolute -right-6 -top-6 hidden items-center gap-2 rounded-xl border bg-card p-3 shadow-lg sm:flex"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-accent">
          <Bell className="h-4 w-4" />
        </div>
        <div className="text-xs">
          <div className="font-medium">Fee reminder sent</div>
          <div className="text-muted-foreground">to 42 parents</div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.55 }}
        className="absolute -bottom-6 -left-6 hidden items-center gap-2 rounded-xl border bg-card p-3 shadow-lg sm:flex"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CalendarDays className="h-4 w-4" />
        </div>
        <div className="text-xs">
          <div className="font-medium">Mid-term exams</div>
          <div className="text-muted-foreground">starts in 3 days</div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="absolute -bottom-2 right-4 hidden items-center gap-2 rounded-xl border bg-card p-2.5 shadow-lg sm:flex"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary/15 text-secondary">
          <Users className="h-3.5 w-3.5" />
        </div>
        <div className="text-xs font-medium">12 new admissions</div>
      </motion.div>
    </div>
  );
}
