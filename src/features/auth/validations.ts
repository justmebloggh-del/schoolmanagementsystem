import { z } from "zod";

export const signUpSchema = z.object({
  schoolName: z.string().min(2, "School name is required"),
  fullName: z.string().min(2, "Your name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  referralCode: z.string().max(20).optional().or(z.literal("")),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

export const SELF_JOIN_ROLES = [
  "teacher",
  "class_teacher",
  "accountant",
  "parent",
  "student",
  "receptionist",
  "librarian",
  "transport_officer",
  "nurse",
  "store_keeper",
  "security",
] as const;

export const SELF_JOIN_ROLE_LABELS: Record<(typeof SELF_JOIN_ROLES)[number], string> = {
  teacher: "Teacher",
  class_teacher: "Class Teacher",
  accountant: "Accountant",
  parent: "Parent",
  student: "Student",
  receptionist: "Receptionist",
  librarian: "Librarian",
  transport_officer: "Transport Officer",
  nurse: "Nurse",
  store_keeper: "Store Keeper",
  security: "Security",
};

export const joinSchoolSchema = z.object({
  joinCode: z.string().min(6, "Join code must be 6 characters").max(6),
  requestedRole: z.enum(SELF_JOIN_ROLES),
  fullName: z.string().min(2, "Your name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type JoinSchoolInput = z.infer<typeof joinSchoolSchema>;

export const signInSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type SignInInput = z.infer<typeof signInSchema>;
