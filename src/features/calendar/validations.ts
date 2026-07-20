import { z } from "zod";

export const eventCategories = [
  "academic",
  "exam",
  "holiday",
  "meeting",
  "sports",
  "other",
] as const;

export const eventSchema = z
  .object({
    title: z.string().min(1, "Title is required").max(200),
    description: z.string().max(1000).optional(),
    category: z.enum(eventCategories),
    startsOn: z.string().min(1, "Start date is required"),
    endsOn: z.string().optional(),
  })
  .refine((data) => !data.endsOn || data.endsOn >= data.startsOn, {
    message: "End date cannot be before the start date",
  });
