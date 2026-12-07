import { BookOpen, Mail, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";

const FAQS = [
  {
    q: "How do I add students?",
    a: "Go to Students → New Student, or approve applications from the Admissions module — approved applicants are enrolled automatically.",
  },
  {
    q: "How do staff join my school?",
    a: "Share the join code from Settings. Staff sign up with it and appear under Settings → Pending members for you to approve.",
  },
  {
    q: "How do I record exam results?",
    a: "Create an exam in Examinations, open it, pick a subject, and enter scores per student. Report Cards pulls from these results automatically.",
  },
  {
    q: "Who can see payroll and health records?",
    a: "Payroll is visible to admin tiers and the accountant only. Health Centre records are visible to admin tiers and the nurse only.",
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Support" description="Get help with your school workspace." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> Email us
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              We reply within one business day.
            </p>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href="mailto:support@gaffer.app" />}
            >
              support@gaffer.app
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" /> Send feedback
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Spotted a bug or missing a feature? Tell us — it shapes the roadmap.
            </p>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href="mailto:feedback@gaffer.app?subject=Feedback" />}
            >
              feedback@gaffer.app
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" /> Frequently asked
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-4">
            {FAQS.map((f) => (
              <div key={f.q}>
                <dt className="text-sm font-medium">{f.q}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
