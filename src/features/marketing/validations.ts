import { z } from "zod";

export const demoRequestSchema = z.object({
  schoolName: z.string().min(2, "School name is required"),
  contactName: z.string().min(2, "Your name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().optional(),
  message: z.string().optional(),
});

export type DemoRequestInput = z.infer<typeof demoRequestSchema>;
