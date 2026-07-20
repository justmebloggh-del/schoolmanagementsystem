import { z } from "zod";

export const submitAssignmentSchema = z.object({
  assignmentId: z.string().uuid(),
  content: z.string().max(10000).optional(),
  filePath: z.string().max(300).optional(),
});

export const gradeSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
  grade: z.coerce.number().min(0),
  maxGrade: z.coerce.number().positive(),
  feedback: z.string().max(2000).optional(),
});

export const leaveRequestSchema = z
  .object({
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    reason: z.string().min(1, "Reason is required").max(1000),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: "End date cannot be before the start date",
  });

export const staffReportTypes = [
  "weekly",
  "monthly",
  "term",
  "department",
  "academic",
  "field_trip",
  "incident",
] as const;

export const staffReportSchema = z.object({
  reportType: z.enum(staffReportTypes),
  title: z.string().min(1, "Title is required").max(200),
  body: z.string().min(1, "Report body is required").max(10000),
  attachmentPath: z.string().max(300).optional(),
});

export const SUBMISSIONS_BUCKET = "assignment-files";
