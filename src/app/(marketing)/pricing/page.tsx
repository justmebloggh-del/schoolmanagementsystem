import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/page-intro";
import { Pricing } from "@/components/marketing/pricing";
import { TrialExplainer } from "@/components/marketing/trial-explainer";
import { CtaBanner } from "@/components/marketing/cta-banner";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple plans for one school or a group of campuses. Fees never pass through Gaffer.",
};

export default function PricingPage() {
  return (
    <>
      <PageIntro eyebrow="Pricing" title="Plans for one school or a whole group">
        Every plan includes every module. Pick the one that fits your size and start with a free trial.
      </PageIntro>
      <Pricing />
      <TrialExplainer />
      <CtaBanner />
    </>
  );
}
