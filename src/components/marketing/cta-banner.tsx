import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CtaBanner() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-br from-primary to-primary/80 px-8 py-14 text-center text-primary-foreground shadow-xl">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Ready to modernize your school?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-primary-foreground/85">
          Join schools across Ghana moving off notebooks and spreadsheets. Start your
          7-day free trial — no card required.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            variant="secondary"
            nativeButton={false}
            render={
              <Link href="/sign-up">
                Start free trial <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <Button
            size="lg"
            variant="outline"
            className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
            nativeButton={false}
            render={<Link href="/contact">Book a demo</Link>}
          />
        </div>
      </div>
    </section>
  );
}
