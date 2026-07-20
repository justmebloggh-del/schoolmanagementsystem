import { z } from "zod";

export const examTypes = ["quiz", "test", "midterm", "final", "other"] as const;

export const examSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  classId: z.string().uuid("Class is required"),
  examType: z.enum(examTypes),
  term: z.string().max(60).optional(),
  examDate: z.string().optional(),
  attachmentPath: z.string().max(300).optional(),
});

export type ExamInput = z.infer<typeof examSchema>;

export const resultEntrySchema = z.object({
  studentId: z.string().uuid(),
  score: z.number().min(0, "Score cannot be negative"),
  remarks: z.string().max(300).optional(),
});

export const saveResultsSchema = z
  .object({
    examId: z.string().uuid(),
    subjectId: z.string().uuid("Subject is required"),
    maxScore: z.number().positive("Max score must be greater than zero"),
    entries: z.array(resultEntrySchema).min(1, "No scores entered"),
  })
  .refine((data) => data.entries.every((e) => e.score <= data.maxScore), {
    message: "Scores cannot exceed the max score",
  });

export type SaveResultsInput = z.infer<typeof saveResultsSchema>;
