"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveSubjectScoresAction } from "@/features/examinations/actions";
import { computeSubjectScoreTotals } from "@/features/examinations/scoring";

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  class_score_1: number | null;
  class_score_2: number | null;
  class_score_3: number | null;
  class_score_4: number | null;
  exam_score: number | null;
}

type FieldKey = "classScore1" | "classScore2" | "classScore3" | "classScore4" | "examScore";

interface RowState {
  classScore1: string;
  classScore2: string;
  classScore3: string;
  classScore4: string;
  examScore: string;
}

function toRowState(s: StudentRow): RowState {
  return {
    classScore1: s.class_score_1?.toString() ?? "",
    classScore2: s.class_score_2?.toString() ?? "",
    classScore3: s.class_score_3?.toString() ?? "",
    classScore4: s.class_score_4?.toString() ?? "",
    examScore: s.exam_score?.toString() ?? "",
  };
}

export function ScoreEntryForm({
  termId,
  classId,
  subjectId,
  students,
}: {
  termId: string;
  classId: string;
  subjectId: string;
  students: StudentRow[];
}) {
  const [rows, setRows] = useState<Record<string, RowState>>(() =>
    Object.fromEntries(students.map((s) => [s.id, toRowState(s)])),
  );
  const [isPending, startTransition] = useTransition();

  const totals = useMemo(() => {
    const out: Record<string, ReturnType<typeof computeSubjectScoreTotals>> = {};
    for (const s of students) {
      const row = rows[s.id];
      out[s.id] = computeSubjectScoreTotals({
        classScore1: row.classScore1 === "" ? null : Number(row.classScore1),
        classScore2: row.classScore2 === "" ? null : Number(row.classScore2),
        classScore3: row.classScore3 === "" ? null : Number(row.classScore3),
        classScore4: row.classScore4 === "" ? null : Number(row.classScore4),
        examScore: row.examScore === "" ? null : Number(row.examScore),
      });
    }
    return out;
  }, [rows, students]);

  function updateField(studentId: string, field: FieldKey, value: string) {
    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }));
  }

  function handleSave() {
    const entries = students.map((s) => {
      const row = rows[s.id];
      return {
        studentId: s.id,
        classScore1: row.classScore1 === "" ? undefined : Number(row.classScore1),
        classScore2: row.classScore2 === "" ? undefined : Number(row.classScore2),
        classScore3: row.classScore3 === "" ? undefined : Number(row.classScore3),
        classScore4: row.classScore4 === "" ? undefined : Number(row.classScore4),
        examScore: row.examScore === "" ? undefined : Number(row.examScore),
      };
    });

    startTransition(async () => {
      const result = await saveSubjectScoresAction({ termId, classId, subjectId, entries });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Scores saved");
      }
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Four class-work scores (out of 60 total, scaled to 50%) and one exam score (out of
        100, scaled to 50%). A red class total means it exceeds 60 — fix before saving.
      </p>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Student</th>
              <th className="px-2 py-2 text-center">CW1</th>
              <th className="px-2 py-2 text-center">CW2</th>
              <th className="px-2 py-2 text-center">CW3</th>
              <th className="px-2 py-2 text-center">CW4</th>
              <th className="px-2 py-2 text-center">Class /60</th>
              <th className="px-2 py-2 text-center">Class 50%</th>
              <th className="px-2 py-2 text-center">Exam /100</th>
              <th className="px-2 py-2 text-center">Exam 50%</th>
              <th className="px-2 py-2 text-center">Final /100</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {students.map((s) => {
              const row = rows[s.id];
              const total = totals[s.id];
              return (
                <tr key={s.id}>
                  <td className="whitespace-nowrap px-3 py-2">
                    <p className="font-medium">
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.student_code}</p>
                  </td>
                  {(["classScore1", "classScore2", "classScore3", "classScore4"] as const).map(
                    (field) => (
                      <td key={field} className="px-2 py-2">
                        <Input
                          type="number"
                          min="0"
                          step="0.5"
                          value={row[field]}
                          onChange={(e) => updateField(s.id, field, e.target.value)}
                          className="h-8 w-16"
                          aria-label={`${field} for ${s.first_name} ${s.last_name}`}
                        />
                      </td>
                    ),
                  )}
                  <td className="px-2 py-2 text-center">
                    {total.classTotalFlagged ? (
                      <Badge variant="destructive">{total.classTotal}</Badge>
                    ) : (
                      total.classTotal
                    )}
                  </td>
                  <td className="px-2 py-2 text-center">{total.classScoreScaled}</td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={row.examScore}
                      onChange={(e) => updateField(s.id, "examScore", e.target.value)}
                      className="h-8 w-20"
                      aria-label={`Exam score for ${s.first_name} ${s.last_name}`}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">{total.examScoreScaled}</td>
                  <td className="px-2 py-2 text-center font-medium">{total.finalScore}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? "Saving..." : "Save scores"}
      </Button>
    </div>
  );
}
