import { z } from "zod";

export const timetableSlotSchema = z.object({
  classId: z.string().uuid(),
  dayOfWeek: z.number().int().min(1).max(5),
  periodNumber: z.number().int().positive(),
  subjectId: z.string().uuid().nullable(),
});

export type TimetableSlotInput = z.infer<typeof timetableSlotSchema>;
