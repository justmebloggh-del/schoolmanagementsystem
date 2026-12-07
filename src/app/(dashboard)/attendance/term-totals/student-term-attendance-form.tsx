"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveStudentTermAttendanceAction } from "@/features/attendance/actions";

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  days_present: number | null;
}

export function StudentTermAttendanceForm({
  termId,
  classId,
  totalDays,
  students,
}: {
  termId: string;
  classId: string;
  totalDays: number;
  students: StudentRow[];
}) {
  const [present, setPresent] = useState<Record<string, string>>(() =>
    Object.fromEntries(students.map((s) => [s.id, s.days_present?.toString() ?? ""])),
  );
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const entries = students
      .filter((s) => present[s.id]?.trim())
      .map((s) => ({ studentId: s.id, daysPresent: Number(present[s.id]) }));

    if (entries.length === 0) {
      toast.error("Enter at least one student's days present");
      return;
    }
    if (entries.some((e) => Number.isNaN(e.daysPresent))) {
      toast.error("Days present must be numbers");
      return;
    }

    startTransition(async () => {
      const result = await saveStudentTermAttendanceAction({ termId, classId, entries });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Attendance totals saved");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Student</th>
              <th className="px-2 py-2 text-center">Days present</th>
              <th className="px-2 py-2 text-center">Days absent</th>
              <th className="px-2 py-2 text-center">Attendance %</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {students.map((s) => {
              const daysPresent = present[s.id] === "" ? null : Number(present[s.id]);
              const absent = daysPresent === null ? null : Math.max(totalDays - daysPresent, 0);
              const pct =
                daysPresent === null || totalDays === 0
                  ? null
                  : Math.round((daysPresent / totalDays) * 100);
              return (
                <tr key={s.id}>
                  <td className="whitespace-nowrap px-3 py-2">
                    <p className="font-medium">
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.student_code}</p>
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      max={totalDays}
                      value={present[s.id] ?? ""}
                      onChange={(e) =>
                        setPresent((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      className="h-8 w-20"
                      aria-label={`Days present for ${s.first_name} ${s.last_name}`}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">{absent ?? "—"}</td>
                  <td className="px-2 py-2 text-center">{pct !== null ? `${pct}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? "Saving..." : "Save attendance totals"}
      </Button>
    </div>
  );
}
