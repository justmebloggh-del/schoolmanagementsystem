import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/page-intro";
import { Contact } from "@/components/marketing/contact";

export const metadata: Metadata = {
  title: "Contact and demo",
  description: "Book a live demo or send us a question.",
};

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Book a demo or ask us anything">
        Tell us about your school and we will show you how Gaffer fits.
      </PageIntro>
      <Contact />
    </>
  );
}
