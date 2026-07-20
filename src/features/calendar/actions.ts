"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { eventSchema } from "./validations";

export interface ActionState {
  error?: string;
}

export async function createEventAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    category: formData.get("category"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("school_events").insert({
    title: parsed.data.title,
    description: parsed.data.description || null,
    category: parsed.data.category,
    starts_on: parsed.data.startsOn,
    ends_on: parsed.data.endsOn || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/calendar");
  return {};
}

export async function deleteEventAction(eventId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("school_events")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", eventId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/calendar");
}
