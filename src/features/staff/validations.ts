import { z } from "zod";
import { ASSIGNABLE_STAFF_ROLES } from "@/lib/roles";

export const staffEditSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  phone: z.string().optional(),
  role: z.enum(ASSIGNABLE_STAFF_ROLES as [string, ...string[]]),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  employmentDate: z.string().optional(),
});

export type StaffEditInput = z.infer<typeof staffEditSchema>;
