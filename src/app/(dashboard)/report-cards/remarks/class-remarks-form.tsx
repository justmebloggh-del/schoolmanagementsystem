"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveClassRemarksAction } from "@/features/report-cards/remarks-actions";

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  conduct: string | null;
  class_teacher_remark: string | null;
  head_remark: string | null;
}

type FieldKey = "conduct" | "classTeacherRemark" | "headRemark";

export function ClassRemarksForm({ termId, students }: { termId: string; students: StudentRow[] }) {
  const [rows, setRows] = useState<Record<string, Record<FieldKey, string>>>(() =>
    Object.fromEntries(
      students.map((s) => [
        s.id,
        {
          conduct: s.conduct ?? "",
          classTeacherRemark: s.class_teacher_remark ?? "",
          headRemark: s.head_remark ?? "",
        },
      ]),
    ),
  );
  const [isPending, startTransition] = useTransition();

  function updateField(studentId: string, field: FieldKey, value: string) {
    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }));
  }

  function handleSaveAll() {
    const entries = students.map((s) => ({
      studentId: s.id,
      conduct: rows[s.id].conduct || undefined,
      classTeacherRemark: rows[s.id].classTeacherRemark || undefined,
      headRemark: rows[s.id].headRemark || undefined,
    }));

    startTransition(async () => {
      const result = await saveClassRemarksAction({ termId, entries });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Remarks saved for the whole class");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="divide-y rounded-lg border">
        {students.map((s) => (
          <div key={s.id} className="grid gap-3 p-4 sm:grid-cols-[10rem_1fr_1fr_1fr]">
            <p className="self-center font-medium">
              {s.first_name} {s.last_name}
            </p>
            <Textarea
              placeholder="Conduct"
              rows={2}
              value={rows[s.id].conduct}
              onChange={(e) => updateField(s.id, "conduct", e.target.value)}
            />
            <Textarea
              placeholder="Class teacher's remark (auto-filled from average if left blank)"
              rows={2}
              value={rows[s.id].classTeacherRemark}
              onChange={(e) => updateField(s.id, "classTeacherRemark", e.target.value)}
            />
            <Textarea
              placeholder="Head's remark (auto-filled from average if left blank)"
              rows={2}
              value={rows[s.id].headRemark}
              onChange={(e) => updateField(s.id, "headRemark", e.target.value)}
            />
          </div>
        ))}
      </div>
      <Button onClick={handleSaveAll} disabled={isPending}>
        {isPending ? "Saving..." : "Save all"}
      </Button>
    </div>
  );
}
