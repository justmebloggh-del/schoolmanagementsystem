import type { LucideIcon } from "lucide-react";
import { Flag, Globe2, Cloud, ShieldCheck, Zap, Building2, Banknote, Smartphone, WifiOff, Sparkles } from "lucide-react";

interface Reason {
  icon: LucideIcon;
  title: string;
  description: string;
  planned?: boolean;
}

const REASONS: Reason[] = [
  { icon: Flag, title: "Built for Ghana", description: "GES structure, Ghana Card, and Mobile Money considered from day one." },
  { icon: Globe2, title: "Ready for Africa", description: "A tenant model designed to scale to schools across the continent." },
  { icon: Cloud, title: "Cloud-based", description: "Access your school's data from anywhere, on any device." },
  { icon: ShieldCheck, title: "Secure by design", description: "Row Level Security keeps every school's data completely isolated." },
  { icon: Zap, title: "Fast", description: "A modern stack built for speed, not a decade-old codebase." },
  { icon: Building2, title: "Multi-school ready", description: "Each school gets its own isolated workspace under one platform." },
  { icon: Banknote, title: "Affordable", description: "Priced for Ghanaian schools, not enterprise procurement budgets." },
  { icon: Smartphone, title: "Mobile-friendly", description: "Every screen works on the phones your staff already carry." },
  { icon: WifiOff, title: "Offline ready", description: "Work through spotty connectivity without losing data.", planned: true },
  { icon: Sparkles, title: "AI ready", description: "Architecture prepared for AI features as they roll out.", planned: true },
];

export function WhyChoose() {
  return (
    <section className="border-y bg-muted/30 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why choose Gaffer</h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {REASONS.map((reason) => (
            <div key={reason.title} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <reason.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold">
                {reason.title}
                {reason.planned && (
                  <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                    planned
                  </span>
                )}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">{reason.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
