import Link from "next/link";
import { NotebookPen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/page-header";
import { getCurrentTerm } from "@/features/portal/queries";
import { getReportCardData } from "@/features/report-cards/queries";
import { ReportCard } from "./report-card";
import { PrintButton } from "@/app/student/results/print-button";
import { ActionButton } from "@/components/dashboard/action-button";
import { releaseResultsAction, withdrawResultsAction } from "@/features/ops/actions";

const SELECT_CLASS =
  "h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export default async function ReportCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; studentId?: string; termId?: string }>;
}) {
  const { classId, studentId, termId: termIdParam } = await searchParams;
  const supabase = await createClient();
  const currentTerm = await getCurrentTerm();
  const termId = termIdParam ?? currentTerm?.id ?? "";

  const { data: released } =
    classId && termId
      ? await supabase.from("report_releases").select("id").eq("class_id", classId).eq("term_id", termId).maybeSingle()
      : { data: null };

  const [{ data: classes }, { data: terms }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name").returns<{ id: string; name: string }[]>(),
    supabase
      .from("terms")
      .select("id, name")
      .is("deleted_at", null)
      .order("starts_on", { ascending: false })
      .returns<{ id: string; name: string }[]>(),
  ]);

  let students: { id: string; first_name: string; last_name: string }[] = [];
  if (classId) {
    const { data } = await supabase
      .from("students")
      .select("id, first_name, last_name")
      .eq("class_id", classId)
      .eq("status", "active")
      .order("last_name")
      .returns<{ id: string; first_name: string; last_name: string }[]>();
    students = data ?? [];
  }

  const reportCard =
    studentId && termId ? await getReportCardData({ studentId, termId }) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Report Cards"
        description="GES-style terminal report cards, drawn from scores, attendance, and remarks."
        actions={
          classId ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link href={`/report-cards/remarks?classId=${classId}&termId=${termId}`}>
                    <NotebookPen className="h-4 w-4" /> Remarks &amp; conduct
                  </Link>
                }
              />
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={`/report-cards/class?classId=${classId}&termId=${termId}`}>Print whole class</Link>}
              />
              {released ? (
                <ActionButton label="Withdraw from parents" action={withdrawResultsAction.bind(null, classId, termId)} successMessage="Results hidden from parents" />
              ) : (
                <ActionButton label="Release to parents" variant="default" action={releaseResultsAction.bind(null, classId, termId)} successMessage="Released. Parents can now see these results" />
              )}
            </div>
          ) : undefined
        }
      />

      <Card className="print:hidden">
        <CardContent className="pt-6">
          <form action="/report-cards" className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="classId">Class</Label>
              <select id="classId" name="classId" defaultValue={classId ?? ""} required className={SELECT_CLASS}>
                <option value="" disabled>
                  Select a class
                </option>
                {(classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {classId ? (
              <div className="space-y-1.5">
                <Label htmlFor="studentId">Student</Label>
                <select
                  id="studentId"
                  name="studentId"
                  defaultValue={studentId ?? ""}
                  className={SELECT_CLASS}
                >
                  <option value="">Pick a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="termId">Term</Label>
              <select id="termId" name="termId" defaultValue={termId} required className={SELECT_CLASS}>
                <option value="" disabled>
                  Select a term
                </option>
                {(terms ?? []).map((t) => (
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

      {reportCard ? (
        <>
          <div className="print:hidden">
            <PrintButton />
          </div>
          <ReportCard data={reportCard} editable />
        </>
      ) : studentId ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          This student isn&apos;t assigned to a class, or the term couldn&apos;t be found.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Choose a class, student, and term above to view a report card.
        </p>
      )}
    </div>
  );
}
