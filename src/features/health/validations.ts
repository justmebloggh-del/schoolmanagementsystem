import { z } from "zod";

export const healthVisitSchema = z.object({
  studentId: z.string().uuid("Student is required"),
  visitDate: z.string().optional(),
  complaint: z.string().min(1, "Complaint is required").max(500),
  treatment: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
});
