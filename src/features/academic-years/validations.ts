import { z } from "zod";

export const academicYearSchema = z.object({
  name: z.string().min(1, "Name is required").max(60),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
});

export type AcademicYearInput = z.infer<typeof academicYearSchema>;

export const termSchema = z.object({
  academicYearId: z.string().uuid("Academic year is required"),
  name: z.string().min(1, "Name is required").max(60),
  termNumber: z.coerce.number().int().min(1).max(3),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
});

export type TermInput = z.infer<typeof termSchema>;
