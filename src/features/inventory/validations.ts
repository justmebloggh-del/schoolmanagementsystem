import { z } from "zod";

export const inventoryItemSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  category: z.string().max(80).optional(),
  quantity: z.coerce.number().min(0).default(0),
  unit: z.string().max(30).optional(),
  location: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});
