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

export const termAttendanceTotalSchema = z.object({
  termId: z.string().uuid("Term is required"),
  classId: z.string().uuid().optional(),
  totalDays: z.coerce.number().int().positive("Total school days must be greater than zero"),
});

export type TermAttendanceTotalInput = z.infer<typeof termAttendanceTotalSchema>;

export const studentTermAttendanceEntrySchema = z.object({
  studentId: z.string().uuid(),
  daysPresent: z.number().int().min(0),
});

export const saveStudentTermAttendanceSchema = z.object({
  termId: z.string().uuid("Term is required"),
  classId: z.string().uuid("Class is required"),
  entries: z.array(studentTermAttendanceEntrySchema).min(1, "No students to mark"),
});

export type SaveStudentTermAttendanceInput = z.infer<typeof saveStudentTermAttendanceSchema>;
