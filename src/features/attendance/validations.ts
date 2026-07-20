import { z } from "zod";

export const attendanceStatuses = ["present", "absent", "late", "excused"] as const;

export const attendanceEntrySchema = z.object({
  studentId: z.string().uuid(),
  status: z.enum(attendanceStatuses),
});

export const markAttendanceSchema = z.object({
  classId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  entries: z.array(attendanceEntrySchema).min(1, "No students to mark"),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
