import { z } from "zod";

export const payrollRecordSchema = z.object({
  profileId: z.string().uuid("Staff member is required"),
  period: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Period must look like 2026-07"),
  baseSalary: z.coerce.number().min(0, "Base salary cannot be negative"),
  allowances: z.coerce.number().min(0).default(0),
  deductions: z.coerce.number().min(0).default(0),
  notes: z.string().max(500).optional(),
});
