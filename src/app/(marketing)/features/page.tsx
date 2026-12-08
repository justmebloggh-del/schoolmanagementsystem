import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/page-intro";
import { Features } from "@/components/marketing/features";
import { ModulePreviews } from "@/components/marketing/module-previews";
import { CtaBanner } from "@/components/marketing/cta-banner";

export const metadata: Metadata = {
  title: "Features",
  description: "Every module your school runs on, from admissions to report cards, in one platform.",
};

export default function FeaturesPage() {
  return (
    <>
      <PageIntro eyebrow="Features" title="Everything your school runs on, in one platform">
        Open any module to see what it does and how it works. All of them share one set of student,
        class and staff records.
      </PageIntro>
      <Features showHeading={false} />
      <ModulePreviews />
      <CtaBanner />
    </>
  );
}
