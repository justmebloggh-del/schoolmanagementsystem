import { z } from "zod";

export const classSchema = z.object({
  name: z.string().min(1, "Class name is required"),
  level: z.string().optional(),
  stream: z.string().optional(),
  classTeacherId: z.string().optional(),
});

export type ClassInput = z.infer<typeof classSchema>;

export const studentSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  studentCode: z.string().min(1, "Student ID is required"),
  gender: z.enum(["male", "female"]).optional(),
  dateOfBirth: z.string().optional(),
  classId: z.string().optional(),
  address: z.string().optional(),
  guardianName: z.string().optional(),
  guardianRelationship: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().email("Enter a valid email").optional().or(z.literal("")),
});

export type StudentInput = z.infer<typeof studentSchema>;
