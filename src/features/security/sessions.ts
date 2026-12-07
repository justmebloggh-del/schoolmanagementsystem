"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface MySession {
  id: string;
  createdAt: string;
  updatedAt: string | null;
  userAgent: string | null;
  ip: string | null;
  notAfter: string | null;
  aal: string | null;
}

export async function getMySessions(): Promise<MySession[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_my_sessions");
  if (!data) return [];

  return data.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    userAgent: row.user_agent,
    ip: row.ip,
    notAfter: row.not_after,
    aal: row.aal,
  }));
}

export interface ActionState {
  error?: string;
}

export async function revokeMySessionAction(sessionId: string): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_my_session", { p_session_id: sessionId });
  if (error) return { error: error.message };

  revalidatePath("/settings/security");
  return {};
}
