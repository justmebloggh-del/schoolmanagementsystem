import { z } from "zod";

export const audiences = ["all", "staff", "students", "parents"] as const;

export const announcementSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  body: z.string().min(1, "Message is required").max(5000),
  audience: z.enum(audiences),
});
