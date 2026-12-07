import { z } from "zod";

export const gradingBandSchema = z
  .object({
    min: z.number().min(0).max(100),
    max: z.number().min(0).max(100),
    grade: z.string().min(1).max(10),
    remark: z.string().min(1).max(60),
  })
  .refine((b) => b.max >= b.min, { message: "Band max must be greater than or equal to min" });

export const gradingScaleSchema = z.object({
  scaleType: z.enum(["kg_primary", "jhs"]),
  bands: z.array(gradingBandSchema).min(1, "At least one band is required"),
});

export type GradingScaleInput = z.infer<typeof gradingScaleSchema>;
