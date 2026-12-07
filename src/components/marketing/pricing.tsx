"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Cycle = "monthly" | "annual";

interface Plan {
  name: string;
  description: string;
  monthly: number | null;
  annual: number | null;
  features: string[];
  highlighted?: boolean;
  cta: string;
}

const PLANS: Plan[] = [
  {
    name: "Starter",
    description: "Perfect for small schools.",
    monthly: 150,
    annual: 1500,
    features: [
      "7-day free trial, no card required",
      "Up to 300 students",
      "Student, class, and attendance management",
      "Email support",
    ],
    cta: "Start free trial",
  },
  {
    name: "Professional",
    description: "For growing schools that need everything.",
    monthly: 400,
    annual: 4000,
    features: [
      "Unlimited students",
      "All modules, including Finance and Library",
      "Parent, Teacher, and Student portals",
      "SMS integration",
      "Priority support",
    ],
    highlighted: true,
    cta: "Start free trial",
  },
  {
    name: "Enterprise",
    description: "For multi-campus institutions and school groups.",
    monthly: null,
    annual: null,
    features: [
      "Unlimited everything, multiple campuses",
      "API access",
      "Dedicated support and training",
      "Custom integrations, white-label option",
      "Advanced analytics",
    ],
    cta: "Contact us",
  },
];

export function Pricing() {
  const [cycle, setCycle] = useState<Cycle>("monthly");

  return (
    <section id="pricing" className="py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-muted-foreground">
            Every plan starts with a 7-day free trial. No credit card required.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <Tabs value={cycle} onValueChange={(v) => setCycle(v as Cycle)}>
            <TabsList>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
              <TabsTrigger value="annual">
                Annual <Badge variant="secondary" className="ml-1">2 months free</Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Card
              key={plan.name}
              className={
                plan.highlighted
                  ? "border-primary shadow-lg ring-1 ring-primary/20"
                  : undefined
              }
            >
              <CardHeader>
                {plan.highlighted && (
                  <Badge className="w-fit">Most popular</Badge>
                )}
                <h3 className="text-xl font-semibold">{plan.name}</h3>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
                <div className="mt-4">
                  {plan.monthly !== null ? (
                    <>
                      <span className="text-4xl font-bold">
                        GHS {cycle === "monthly" ? plan.monthly : Math.round(plan.annual! / 12)}
                      </span>
                      <span className="text-muted-foreground">/month</span>
                      {cycle === "annual" && (
                        <div className="text-xs text-muted-foreground">
                          billed GHS {plan.annual} annually
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-4xl font-bold">Custom</span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2.5 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  nativeButton={false}
                  render={
                    <Link href={plan.monthly !== null ? "/sign-up" : "#contact"}>
                      {plan.cta}
                    </Link>
                  }
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
