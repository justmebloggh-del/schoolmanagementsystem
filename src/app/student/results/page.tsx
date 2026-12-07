import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentStudent, getCurrentTerm } from "@/features/portal/queries";
import { getReportCardData } from "@/features/report-cards/queries";
import { ReportCard } from "@/app/(dashboard)/report-cards/report-card";
import { PrintButton } from "./print-button";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function StudentResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ termId?: string }>;
}) {
  const student = await getCurrentStudent();
  if (!student) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Account not linked.</p>;
  }

  const { termId: termIdParam } = await searchParams;
  const currentTerm = await getCurrentTerm();
  const termId = termIdParam ?? currentTerm?.id ?? "";

  const supabase = await createClient();
  const { data: terms } = await supabase
    .from("terms")
    .select("id, name")
    .is("deleted_at", null)
    .order("starts_on", { ascending: false })
    .returns<{ id: string; name: string }[]>();

  const reportCard = termId ? await getReportCardData({ studentId: student.id, termId }) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Results"
        description={`${student.first_name} ${student.last_name} · ${student.class?.name ?? ""}`}
        actions={reportCard ? <PrintButton /> : undefined}
      />

      {terms && terms.length > 1 ? (
        <Card className="print:hidden">
          <CardContent className="pt-6">
            <form action="/student/results" className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="termId">Term</Label>
                <select id="termId" name="termId" defaultValue={termId} className={SELECT_CLASS}>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" variant="outline">
                View
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {reportCard ? (
        <ReportCard data={reportCard} />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="py-8 text-center text-sm text-muted-foreground">
              No term has been set as current yet — check back once your school sets one.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
