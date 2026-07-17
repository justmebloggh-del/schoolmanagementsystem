import { Hero } from "@/components/marketing/hero";
import { Trust } from "@/components/marketing/trust";
import { Features } from "@/components/marketing/features";
import { WhyChoose } from "@/components/marketing/why-choose";
import { ModulePreviews } from "@/components/marketing/module-previews";
import { Pricing } from "@/components/marketing/pricing";
import { TrialExplainer } from "@/components/marketing/trial-explainer";
import { Contact } from "@/components/marketing/contact";
import { CtaBanner } from "@/components/marketing/cta-banner";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Trust />
      <Features />
      <WhyChoose />
      <div id="modules">
        <ModulePreviews />
      </div>
      <Pricing />
      <TrialExplainer />
      <Contact />
      <CtaBanner />
    </>
  );
}
