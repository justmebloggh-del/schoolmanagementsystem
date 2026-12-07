"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERIODS, WEEKDAYS } from "@/lib/timetable";
import { setTimetableSlotAction } from "@/features/timetable/actions";

interface SubjectOption {
  id: string;
  name: string;
  teacher: { full_name: string } | null;
}

interface SlotInput {
  day_of_week: number;
  period_number: number;
  subject_id: string | null;
}

function slotKey(day: number, period: number) {
  return `${day}-${period}`;
}

export function TimetableGrid({
  classId,
  subjects,
  slots,
  editable = false,
}: {
  classId: string;
  subjects: SubjectOption[];
  slots: SlotInput[];
  editable?: boolean;
}) {
  const [grid, setGrid] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(slots.map((s) => [slotKey(s.day_of_week, s.period_number), s.subject_id])),
  );
  const [, startTransition] = useTransition();

  const subjectsById = new Map(subjects.map((s) => [s.id, s]));

  function onCellChange(day: number, period: number, value: string) {
    const subjectId = value === "__none__" ? null : value;
    setGrid((prev) => ({ ...prev, [slotKey(day, period)]: subjectId }));
    startTransition(async () => {
      const result = await setTimetableSlotAction({
        classId,
        dayOfWeek: day,
        periodNumber: period,
        subjectId,
      });
      if (result?.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b bg-muted/40">
            <th className="px-3 py-2 text-left text-xs text-muted-foreground">Period</th>
            {WEEKDAYS.map((day) => (
              <th key={day.value} className="px-3 py-2 text-left">
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERIODS.map((period) => (
            <tr key={period} className="border-b last:border-0">
              <td className="px-3 py-2 text-xs font-medium text-muted-foreground">{period}</td>
              {WEEKDAYS.map((day) => {
                const subjectId = grid[slotKey(day.value, period)] ?? null;
                const subject = subjectId ? subjectsById.get(subjectId) : null;
                return (
                  <td key={day.value} className="min-w-36 px-2 py-1.5">
                    {editable ? (
                      <Select
                        value={subjectId ?? "__none__"}
                        onValueChange={(v) => onCellChange(day.value, period, v ?? "__none__")}
                      >
                        <SelectTrigger className="h-8 w-full">
                          <SelectValue placeholder="—" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">—</SelectItem>
                          {subjects.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : subject ? (
                      <div>
                        <p className="font-medium">{subject.name}</p>
                        {subject.teacher && (
                          <p className="text-xs text-muted-foreground">{subject.teacher.full_name}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
