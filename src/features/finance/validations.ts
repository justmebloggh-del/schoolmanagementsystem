import { z } from "zod";

export const paymentMethods = [
  "cash",
  "bank_transfer",
  "mobile_money",
  "cheque",
  "other",
] as const;

export const feeStructureSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  term: z.string().max(60).optional(),
  classId: z.string().uuid().optional(),
});

export const feePaymentSchema = z.object({
  studentId: z.string().uuid("Student is required"),
  feeStructureId: z.string().uuid().optional(),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  method: z.enum(paymentMethods),
  reference: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
  paidOn: z.string().optional(),
});
