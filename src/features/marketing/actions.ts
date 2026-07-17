"use server";

import { createClient } from "@/lib/supabase/server";
import { demoRequestSchema } from "./validations";

export interface DemoRequestState {
  error?: string;
  success?: boolean;
}

export async function submitDemoRequest(
  _prevState: DemoRequestState,
  formData: FormData,
): Promise<DemoRequestState> {
  const parsed = demoRequestSchema.safeParse({
    schoolName: formData.get("schoolName"),
    contactName: formData.get("contactName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    message: formData.get("message") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("demo_requests").insert({
    school_name: parsed.data.schoolName,
    contact_name: parsed.data.contactName,
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    message: parsed.data.message || null,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}
