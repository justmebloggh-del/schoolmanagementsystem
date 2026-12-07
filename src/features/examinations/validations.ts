import { z } from "zod";

export const examSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  classId: z.string().uuid("Class is required"),
  termId: z.string().uuid().optional(),
  examDate: z.string().optional(),
  attachmentPath: z.string().max(300).optional(),
});

export type ExamInput = z.infer<typeof examSchema>;

// Four class-work components (summed out of 60, scaled to 50%) plus one
// end-of-term exam score (out of 100, scaled to 50%) — the GES SBA split.
// The DB trigger (compute_subject_score_totals) computes and stores the
// scaled/final values; this schema only validates raw entry.
export const scoreEntrySchema = z.object({
  studentId: z.string().uuid(),
  classScore1: z.number().min(0).optional(),
  classScore2: z.number().min(0).optional(),
  classScore3: z.number().min(0).optional(),
  classScore4: z.number().min(0).optional(),
  examScore: z.number().min(0).max(100).optional(),
});

export const saveSubjectScoresSchema = z.object({
  termId: z.string().uuid("Term is required"),
  classId: z.string().uuid("Class is required"),
  subjectId: z.string().uuid("Subject is required"),
  entries: z.array(scoreEntrySchema).min(1, "No scores entered"),
});

export type SaveSubjectScoresInput = z.infer<typeof saveSubjectScoresSchema>;
