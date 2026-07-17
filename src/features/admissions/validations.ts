import { z } from "zod";

export const applicationSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  gender: z.enum(["male", "female"]).optional(),
  dateOfBirth: z.string().optional(),
  applyingForLevel: z.string().optional(),
  address: z.string().optional(),
  guardianName: z.string().min(2, "Guardian name is required"),
  guardianRelationship: z.string().optional(),
  guardianPhone: z.string().min(6, "A phone number is required"),
  guardianEmail: z.string().email("Enter a valid email").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;
