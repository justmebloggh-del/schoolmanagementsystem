import type { ReportCardData } from "@/features/report-cards/queries";
import { RemarksEditor } from "./remarks-editor";

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function ReportCard({
  data,
  editable = false,
}: {
  data: ReportCardData;
  editable?: boolean;
}) {
  const { student, school, term, subjects, attendance, remarks } = data;

  return (
    <div className="break-inside-avoid rounded-lg border bg-background p-6 text-sm print:break-after-page print:rounded-none print:border-0 print:p-8">
      <header className="flex items-center gap-4 border-b pb-4">
        {school.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={school.logo_url} alt="" className="h-16 w-16 object-contain" />
        ) : null}
        <div className="flex-1 text-center">
          <h1 className="text-lg font-bold uppercase tracking-wide">{school.name}</h1>
          {school.motto ? <p className="text-xs italic text-muted-foreground">&ldquo;{school.motto}&rdquo;</p> : null}
          <p className="mt-1 text-sm font-medium">Terminal Report Card</p>
        </div>
        {school.logo_url ? <div className="h-16 w-16" /> : null}
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Name</dt>
          <dd className="font-medium">
            {student.first_name} {student.last_name}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Student ID</dt>
          <dd className="font-medium">{student.student_code}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Class</dt>
          <dd className="font-medium">{student.class?.name ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Term</dt>
          <dd className="font-medium">
            {term.name}
            {term.academic_year ? ` · ${term.academic_year.name}` : ""}
          </dd>
        </div>
      </dl>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="px-2 py-1.5 text-left">Subject</th>
              <th className="px-2 py-1.5 text-center">Class (50%)</th>
              <th className="px-2 py-1.5 text-center">Exam (50%)</th>
              <th className="px-2 py-1.5 text-center">Final (100%)</th>
              <th className="px-2 py-1.5 text-center">Grade</th>
              <th className="px-2 py-1.5 text-center">Position</th>
              <th className="px-2 py-1.5 text-left">Remark</th>
            </tr>
          </thead>
          <tbody>
            {subjects.length > 0 ? (
              subjects.map((s) => (
                <tr key={s.subjectId} className="border-b last:border-0">
                  <td className="px-2 py-1.5">{s.subjectName}</td>
                  <td className="px-2 py-1.5 text-center">
                    {s.classTotal}/60 → {(Math.min(s.classTotal, 60) / 60 * 50).toFixed(1)}
                  </td>
                  <td className="px-2 py-1.5 text-center">{s.examScore ?? "—"}</td>
                  <td className="px-2 py-1.5 text-center font-medium">{s.finalScore}</td>
                  <td className="px-2 py-1.5 text-center">{s.grade ?? "—"}</td>
                  <td className="px-2 py-1.5 text-center">{s.position ? ordinal(s.position) : "—"}</td>
                  <td className="px-2 py-1.5">{s.remark ?? "—"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-2 py-6 text-center text-muted-foreground">
                  No scores recorded for this term yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Overall average</dt>
          <dd className="font-medium">{data.overallAverage ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Class position</dt>
          <dd className="font-medium">
            {data.overallPosition ? `${ordinal(data.overallPosition)} of ${data.classSize}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Attendance</dt>
          <dd className="font-medium">
            {attendance.daysPresent ?? "—"}/{attendance.totalDays || "—"} days
            {attendance.percent !== null ? ` (${attendance.percent}%)` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Days absent</dt>
          <dd className="font-medium">{attendance.daysAbsent ?? "—"}</dd>
        </div>
      </div>

      {editable ? (
        <div className="mt-4 border-t pt-4">
          <RemarksEditor
            studentId={student.id}
            termId={term.id}
            conduct={remarks.conduct}
            classTeacherRemark={remarks.classTeacherRemark}
            headRemark={remarks.headRemark}
          />
        </div>
      ) : null}

      <div className="mt-4 grid gap-2 border-t pt-4 text-xs sm:grid-cols-3">
        <p>
          <span className="text-muted-foreground">Conduct: </span>
          {remarks.conduct ?? "—"}
        </p>
        <p>
          <span className="text-muted-foreground">Class teacher&apos;s remark: </span>
          {remarks.classTeacherRemark ?? "—"}
        </p>
        <p>
          <span className="text-muted-foreground">Head&apos;s remark: </span>
          {remarks.headRemark ?? "—"}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-8 text-xs">
        <div className="text-center">
          <div className="flex h-10 items-end justify-center">
            {student.class?.class_teacher?.signature_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.class.class_teacher.signature_url}
                alt=""
                className="h-9 object-contain"
              />
            ) : null}
          </div>
          <div className="border-t pt-1">
            {student.class?.class_teacher?.full_name ?? "Class Teacher"}
            <p className="text-muted-foreground">Class Teacher</p>
          </div>
        </div>
        <div className="text-center">
          <div className="flex h-10 items-end justify-center">
            {data.headSignatureUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.headSignatureUrl} alt="" className="h-9 object-contain" />
            ) : null}
          </div>
          <div className="border-t pt-1">
            {data.headName ?? data.headTitle}
            <p className="text-muted-foreground">{data.headTitle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
