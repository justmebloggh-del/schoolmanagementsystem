import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { portalHomeForRole } from "@/lib/portal";
import type { Role } from "@/types/database";

// Post-login dispatcher: reads the role and forwards to the right portal.
export default async function PortalDispatchPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: Role }>();

  redirect(portalHomeForRole(profile?.role ?? "student"));
}
