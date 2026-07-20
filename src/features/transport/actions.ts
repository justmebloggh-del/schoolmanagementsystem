"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { routeSchema, vehicleSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createRouteAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = routeSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    fare: formData.get("fare") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("transport_routes").insert({
    name: parsed.data.name,
    description: parsed.data.description || null,
    fare: parsed.data.fare ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/transport");
  return {};
}

export async function createVehicleAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = vehicleSchema.safeParse({
    plateNumber: formData.get("plateNumber"),
    routeId: formData.get("routeId") || undefined,
    capacity: formData.get("capacity") || undefined,
    driverName: formData.get("driverName") || undefined,
    driverPhone: formData.get("driverPhone") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("transport_vehicles").insert({
    plate_number: parsed.data.plateNumber,
    route_id: parsed.data.routeId || null,
    capacity: parsed.data.capacity ?? null,
    driver_name: parsed.data.driverName || null,
    driver_phone: parsed.data.driverPhone || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/transport");
  return {};
}
