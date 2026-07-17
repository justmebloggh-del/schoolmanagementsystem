import { CalendarCheck, CreditCard, ShieldOff, Sparkle } from "lucide-react";

const STEPS = [
  { icon: Sparkle, title: "Day 1", description: "Create your school and start using every module immediately. No card required." },
  { icon: CalendarCheck, title: "Day 5", description: "You'll get a reminder in-app so there are no surprises before your trial ends." },
  { icon: ShieldOff, title: "Day 7", description: "The trial ends. Your data stays safe, but the workspace becomes read-only until you subscribe." },
  { icon: CreditCard, title: "Subscribe anytime", description: "Pick a plan and your school's full access resumes immediately." },
];

export function TrialExplainer() {
  return (
    <section className="border-y bg-muted/30 py-20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            A trial that respects your time
          </h2>
          <p className="mt-4 text-muted-foreground">
            Every new school gets 7 days free, no credit card required, no setup fee,
            cancel anytime.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.title} className="rounded-xl border bg-background p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
