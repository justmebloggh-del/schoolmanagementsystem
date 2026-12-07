"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { logBillingEvent, notifySchoolAdmins } from "@/features/billing/notify";
import type { BillingCycle, PlanCode } from "@/types/database";
import { requireSuperAdmin } from "./auth";

export interface ActionState {
  error?: string;
}

export async function suspendSchoolAction(schoolId: string, reason: string): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };
  if (!reason.trim()) return { error: "A suspension reason is required" };

  const admin = createAdminClient();
  const { error } = await admin
    .from("schools")
    .update({ platform_suspended_at: new Date().toISOString(), platform_suspension_reason: reason.trim() })
    .eq("id", schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(schoolId, "admin_suspended", { actorId: auth.userId, reason: reason.trim() });
  await notifySchoolAdmins(schoolId, {
    category: "system",
    title: "Your account has been suspended",
    body: reason.trim(),
  });

  revalidatePath("/super-admin/schools");
  return {};
}

export async function reactivateSchoolAction(schoolId: string): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("schools")
    .update({ platform_suspended_at: null, platform_suspension_reason: null })
    .eq("id", schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(schoolId, "admin_reactivated", { actorId: auth.userId });
  await notifySchoolAdmins(schoolId, {
    category: "system",
    title: "Your account has been reactivated",
    body: "Gaffer has lifted the suspension on your account. Full access is restored.",
  });

  revalidatePath("/super-admin/schools");
  return {};
}

// Trial length lives on subscriptions.trial_ends_at (the source of truth) —
// schools.trial_ends_at is a denormalized cache synced by a trigger, so
// writing to it directly would just get overwritten on the next
// subscription update.
export async function extendTrialAction(schoolId: string, newTrialEndsAt: string): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("subscriptions")
    .update({ trial_ends_at: newTrialEndsAt })
    .eq("school_id", schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(schoolId, "admin_trial_extended", { actorId: auth.userId, newTrialEndsAt });
  revalidatePath("/super-admin/schools");
  return {};
}

// An operator override — sets the plan/cycle directly rather than going
// through the school's own proration/checkout flow. Clears any scheduled
// downgrade so it doesn't clobber this change at the next renewal.
export async function adminChangePlanAction(
  schoolId: string,
  planCode: PlanCode,
  billingCycle: BillingCycle,
): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { data: plan } = await admin
    .from("billing_plans")
    .select("id")
    .eq("code", planCode)
    .single<{ id: string }>();

  if (!plan) return { error: "Plan not found" };

  const { error } = await admin
    .from("subscriptions")
    .update({
      plan_id: plan.id,
      billing_cycle: billingCycle,
      scheduled_plan_id: null,
      scheduled_billing_cycle: null,
    })
    .eq("school_id", schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(schoolId, "admin_plan_changed", { actorId: auth.userId, planCode, billingCycle });
  revalidatePath("/super-admin/schools");
  return {};
}

export async function adminCancelSubscriptionAction(schoolId: string): Promise<ActionState> {
  const auth = await requireSuperAdmin();
  if ("error" in auth) return { error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("subscriptions")
    .update({ status: "canceled", canceled_at: new Date().toISOString() })
    .eq("school_id", schoolId);

  if (error) return { error: error.message };

  await logBillingEvent(schoolId, "admin_subscription_canceled", { actorId: auth.userId });
  revalidatePath("/super-admin/schools");
  return {};
}
