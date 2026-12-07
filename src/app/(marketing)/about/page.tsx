import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="text-3xl font-semibold">About Gaffer</h1>
      <p className="mt-4 text-muted-foreground">
        Gaffer replaces paper registers, handwritten receipts and spreadsheets in Ghanaian schools.
        One set of student, class and staff records is shared by every module, and it works in a
        browser on a phone, tablet or laptop.
      </p>
      <p className="mt-4 text-muted-foreground">
        Fees never pass through Gaffer. Parents pay the school&apos;s own mobile money or bank
        account. Gaffer shows those details, takes proof of payment, lets the bursar confirm it and
        issues the receipt.
      </p>
      <p className="mt-4 text-muted-foreground">Built with the Data Protection Act, 2012 (Act 843) in mind.</p>
    </div>
  );
}
