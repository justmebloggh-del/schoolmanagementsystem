import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/types/database";

// Gate for every super-admin server action — mirrors requireSchoolAdmin()
// (features/billing/actions.ts) but checks the global super_admin role
// instead of a school-scoped admin tier.
export async function requireSuperAdmin(): Promise<
  { userId: string } | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: Role }>();

  if (profile?.role !== "super_admin") {
    return { error: "Only Gaffer platform admins can do this" };
  }
  return { userId: user.id };
}
