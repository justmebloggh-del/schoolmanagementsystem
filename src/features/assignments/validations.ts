import { z } from "zod";

export const assignmentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  classId: z.string().uuid("Class is required"),
  subjectId: z.string().uuid().optional(),
  description: z.string().max(2000).optional(),
  dueDate: z.string().optional(),
  attachmentPath: z.string().max(300).optional(),
});

export type AssignmentInput = z.infer<typeof assignmentSchema>;
