"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { inventoryItemSchema } from "./validations";

export interface ActionState {
  error?: string;
}

function parseItemForm(formData: FormData) {
  return inventoryItemSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category") || undefined,
    quantity: formData.get("quantity") || 0,
    unit: formData.get("unit") || undefined,
    location: formData.get("location") || undefined,
    notes: formData.get("notes") || undefined,
  });
}

export async function createInventoryItemAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseItemForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("inventory_items").insert({
    name: parsed.data.name,
    category: parsed.data.category || null,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit || null,
    location: parsed.data.location || null,
    notes: parsed.data.notes || null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/inventory");
  return {};
}

export async function updateInventoryItemAction(
  itemId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseItemForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update({
      name: parsed.data.name,
      category: parsed.data.category || null,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit || null,
      location: parsed.data.location || null,
      notes: parsed.data.notes || null,
    })
    .eq("id", itemId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/inventory");
  return {};
}

export async function deleteInventoryItemAction(itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", itemId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/inventory");
}
