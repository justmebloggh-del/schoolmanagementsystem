import { z } from "zod";

export const hostelSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  capacity: z.coerce.number().int().positive().optional(),
  wardenName: z.string().max(120).optional(),
});

export const allocationSchema = z.object({
  hostelId: z.string().uuid("Hostel is required"),
  studentId: z.string().uuid("Student is required"),
  room: z.string().max(60).optional(),
});
