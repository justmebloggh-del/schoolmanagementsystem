import { z } from "zod";

export const routeSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  description: z.string().max(500).optional(),
  fare: z.coerce.number().min(0).optional(),
});

export const vehicleSchema = z.object({
  plateNumber: z.string().min(1, "Plate number is required").max(20),
  routeId: z.string().uuid().optional(),
  capacity: z.coerce.number().int().positive().optional(),
  driverName: z.string().max(120).optional(),
  driverPhone: z.string().max(30).optional(),
});
