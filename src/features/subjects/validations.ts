import { z } from "zod";

export const subjectSchema = z.object({
  name: z.string().min(1, "Subject name is required"),
  code: z.string().optional(),
  teacherId: z.string().optional(),
  stages: z.array(z.enum(["kg", "primary", "jhs"])).optional(),
});

export type SubjectInput = z.infer<typeof subjectSchema>;
