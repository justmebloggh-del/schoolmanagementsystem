import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Hero } from "@/components/marketing/hero";
import { Trust } from "@/components/marketing/trust";
import { WhyChoose } from "@/components/marketing/why-choose";
import { CtaBanner } from "@/components/marketing/cta-banner";

// The home page is a short pitch. Detail lives on its own page and is linked,
// never repeated here: /features (modules), /pricing (plans and the trial), /help, /contact.
export default function HomePage() {
  return (
    <>
      <Hero />
      <Trust />
      <WhyChoose />
      <section className="bg-green-50 py-14 dark:bg-green-900/30">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-green-700" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-semibold">Fees go straight to your school&apos;s account</h2>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Gaffer never holds the money. Parents pay your own mobile money or bank account. Gaffer shows
                the details, takes proof of payment and issues the receipt.
              </p>
            </div>
          </div>
          <Link href="/features/finance" className="inline-flex min-h-11 items-center gap-1 font-medium text-green-700 underline-offset-4 hover:underline">
            How fees work <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
      <CtaBanner />
    </>
  );
}
