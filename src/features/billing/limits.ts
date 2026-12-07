import { createClient } from "@/lib/supabase/server";

// Starter is the only plan with a student cap; Professional/Enterprise
// return null (unlimited). Called right before inserting a new student so
// the limit is enforced at the point that actually matters. Deliberately
// separate from access.ts, which proxy.ts (edge runtime) also imports —
// this file pulls in the server Supabase client and has no business being
// on that import path.
export async function checkStudentLimit(): Promise<{ error?: string }> {
  const supabase = await createClient();

  // subscriptions has two FKs to billing_plans (plan_id and
  // scheduled_plan_id) — PostgREST can't pick one without this hint, and
  // silently returns an error otherwise (which this function must not
  // swallow into "unlimited").
  const { data: sub, error } = await supabase
    .from("subscriptions")
    .select("billing_plans!subscriptions_plan_id_fkey(student_limit)")
    .single<{ billing_plans: { student_limit: number | null } | null }>();

  if (error) {
    return { error: "Could not verify your plan's student limit. Please try again." };
  }

  const limit = sub?.billing_plans?.student_limit;
  if (limit == null) return {};

  const { count } = await supabase
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");

  if ((count ?? 0) >= limit) {
    return {
      error: `Your plan allows up to ${limit} active students. Upgrade your plan in Billing to add more.`,
    };
  }
  return {};
}
