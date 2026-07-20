"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markAttendanceAction } from "@/features/attendance/actions";
import type { AttendanceStatus } from "@/types/database";

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "late", label: "Late" },
  { value: "excused", label: "Excused" },
];

const STATUS_ACTIVE_CLASS: Record<AttendanceStatus, string> = {
  present: "bg-emerald-600 text-white hover:bg-emerald-600/90 border-emerald-600",
  absent: "bg-destructive text-white hover:bg-destructive/90 border-destructive",
  late: "bg-amber-500 text-white hover:bg-amber-500/90 border-amber-500",
  excused: "bg-slate-500 text-white hover:bg-slate-500/90 border-slate-500",
};

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  status: AttendanceStatus | null;
}

export function AttendanceForm({
  classId,
  date,
  students,
}: {
  classId: string;
  date: string;
  students: StudentRow[];
}) {
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(students.map((s) => [s.id, s.status ?? "present"])),
  );
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const entries = students.map((s) => ({
      studentId: s.id,
      status: statuses[s.id] ?? "present",
    }));

    startTransition(async () => {
      const result = await markAttendanceAction(classId, date, entries);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Attendance saved");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="divide-y rounded-lg border">
        {students.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div>
              <p className="font-medium">
                {s.first_name} {s.last_name}
              </p>
              <p className="text-xs text-muted-foreground">{s.student_code}</p>
            </div>
            <div className="flex gap-1.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = statuses[s.id] === opt.value;
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant="outline"
                    className={active ? STATUS_ACTIVE_CLASS[opt.value] : undefined}
                    onClick={() =>
                      setStatuses((prev) => ({ ...prev, [s.id]: opt.value }))
                    }
                  >
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? "Saving..." : "Save Attendance"}
      </Button>
    </div>
  );
}
