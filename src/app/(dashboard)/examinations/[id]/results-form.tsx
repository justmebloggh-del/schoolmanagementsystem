"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveResultsAction } from "@/features/examinations/actions";

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  student_code: string;
  score: number | null;
  remarks: string | null;
}

export function ResultsForm({
  examId,
  subjectId,
  initialMaxScore,
  students,
}: {
  examId: string;
  subjectId: string;
  initialMaxScore: number;
  students: StudentRow[];
}) {
  const [maxScore, setMaxScore] = useState(String(initialMaxScore));
  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(students.map((s) => [s.id, s.score?.toString() ?? ""])),
  );
  const [remarks, setRemarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(students.map((s) => [s.id, s.remarks ?? ""])),
  );
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const max = Number(maxScore);
    if (!maxScore || Number.isNaN(max) || max <= 0) {
      toast.error("Max score must be greater than zero");
      return;
    }

    const entries = students
      .filter((s) => scores[s.id]?.trim())
      .map((s) => ({
        studentId: s.id,
        score: Number(scores[s.id]),
        remarks: remarks[s.id]?.trim() || undefined,
      }));

    if (entries.length === 0) {
      toast.error("Enter at least one score");
      return;
    }
    if (entries.some((e) => Number.isNaN(e.score))) {
      toast.error("Scores must be numbers");
      return;
    }

    startTransition(async () => {
      const result = await saveResultsAction({
        examId,
        subjectId,
        maxScore: max,
        entries,
      });
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Results saved");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="maxScore">Max score</Label>
          <Input
            id="maxScore"
            type="number"
            min="1"
            step="0.5"
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
            className="h-9 w-28"
          />
        </div>
        <p className="pb-2 text-xs text-muted-foreground">
          Applies to every score entered below. Leave a score blank to skip that student.
        </p>
      </div>

      <div className="divide-y rounded-lg border">
        {students.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-40">
              <p className="font-medium">
                {s.first_name} {s.last_name}
              </p>
              <p className="text-xs text-muted-foreground">{s.student_code}</p>
            </div>
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
              <Input
                type="number"
                min="0"
                step="0.5"
                placeholder="Score"
                aria-label={`Score for ${s.first_name} ${s.last_name}`}
                value={scores[s.id] ?? ""}
                onChange={(e) =>
                  setScores((prev) => ({ ...prev, [s.id]: e.target.value }))
                }
                className="h-9 w-24"
              />
              <Input
                type="text"
                placeholder="Remarks (optional)"
                aria-label={`Remarks for ${s.first_name} ${s.last_name}`}
                value={remarks[s.id] ?? ""}
                onChange={(e) =>
                  setRemarks((prev) => ({ ...prev, [s.id]: e.target.value }))
                }
                className="h-9 w-full max-w-56"
              />
            </div>
          </div>
        ))}
      </div>

      <Button onClick={handleSave} disabled={isPending}>
        {isPending ? "Saving..." : "Save Results"}
      </Button>
    </div>
  );
}
