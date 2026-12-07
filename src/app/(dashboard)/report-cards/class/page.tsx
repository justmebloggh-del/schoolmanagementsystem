import { getReportCardData, listStudentsForClassTerm } from "@/features/report-cards/queries";
import { ReportCard } from "../report-card";
import { PrintButton } from "@/app/student/results/print-button";

export default async function ClassReportCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; termId?: string }>;
}) {
  const { classId, termId } = await searchParams;

  if (!classId || !termId) {
    return (
      <p className="text-sm text-muted-foreground">
        A class and term are required — open this page from Report Cards.
      </p>
    );
  }

  const students = await listStudentsForClassTerm(classId);
  const reportCards = (
    await Promise.all(students.map((s) => getReportCardData({ studentId: s.id, termId })))
  ).filter((r) => r !== null);

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PrintButton />
      </div>
      {reportCards.length > 0 ? (
        <div className="space-y-6">
          {reportCards.map((data) => (
            <ReportCard key={data.student.id} data={data} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No active students in this class.</p>
      )}
    </div>
  );
}
