import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-4 text-muted-foreground">
        Gaffer is built with the Data Protection Act, 2012 (Act 843) in mind. This page is a summary while the full Privacy Policy is finalised with
        legal counsel. It will cover how student, guardian, and staff data is
        collected, stored, and protected before the platform accepts real school
        data in production.
      </p>
      <p className="mt-4 text-sm text-muted-foreground">
        In the meantime, note that all data in this environment is scoped per school
        via Row Level Security and no data is shared across schools.
      </p>
    </div>
  );
}
