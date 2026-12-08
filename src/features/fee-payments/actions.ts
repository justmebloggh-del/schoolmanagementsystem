"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { toPesewas } from "@/lib/money";
import { ADMIN_ROLES } from "@/lib/roles";
import {
  availableProviders,
  buildFeeReference,
  initiateFeePayment,
  type FeeProvider,
} from "./providers";
import { settleFeePayment, type SettleOutcome } from "./settle";

export interface StartPaymentResult {
  error?: string;
  redirectUrl?: string;
  instructions?: string;
  reference?: string;
}

/** A parent starts paying a child's fees. Runs as the parent: RLS limits it to their own children. */
export async function startFeePaymentAction(input: {
  studentId: string;
  amount: number;
  provider: FeeProvider;
  phone?: string;
  network?: "mtn-gh" | "vodafone-gh" | "tigo-gh";
}): Promise<StartPaymentResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again" };

  // At most 10 attempts per 10 minutes per parent.
  if (!rateLimit(`pay:${user.id}`, 10, 10 * 60_000).ok) {
    return { error: "Too many attempts. Please wait a few minutes." };
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) return { error: "Enter an amount above zero" };
  // Whole pesewas only, so provider and database always agree.
  if (toPesewas(input.amount) / 100 !== Math.round(input.amount * 100) / 100) return { error: "Invalid amount" };

  const { data: summary } = await supabase.rpc("student_fee_summary", { p_student: input.studentId });
  const balance = Number(summary?.[0]?.balance ?? 0);
  if (balance <= 0) return { error: "There is nothing outstanding for this child" };
  if (input.amount > balance + 0.0001) return { error: "That is more than the outstanding balance" };

  const { data: student } = await supabase
    .from("students")
    .select("id, school_id, first_name, last_name")
    .eq("id", input.studentId)
    .maybeSingle<{ id: string; school_id: string; first_name: string; last_name: string }>();
  if (!student) return { error: "Child not found" };

  const admin = createAdminClient();
  const { data: school } = await admin
    .from("schools")
    .select("online_payments_enabled, paystack_subaccount_code, hubtel_pos_id")
    .eq("id", student.school_id)
    .single<{ online_payments_enabled: boolean; paystack_subaccount_code: string | null; hubtel_pos_id: string | null }>();
  if (!school) return { error: "School not found" };

  const cfg = { paystackSubaccountCode: school.paystack_subaccount_code, hubtelPosId: school.hubtel_pos_id };
  if (!availableProviders({ ...cfg, onlinePaymentsEnabled: school.online_payments_enabled }).includes(input.provider)) {
    return { error: "This payment method is not available for your school" };
  }

  const reference = buildFeeReference(student.id);
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const email = user.email ?? "parent@gaffer.app";

  // Recorded as pending through the parent's own session, so RLS proves they may pay for this child.
  const { error: insertError } = await supabase.from("online_fee_payments").insert({
    student_id: student.id,
    amount: input.amount,
    provider: input.provider,
    reference,
    payer_phone: input.phone ?? null,
    payer_email: email,
    initiated_by: user.id,
  });
  if (insertError) return { error: "You are not allowed to pay for this child" };

  try {
    const started = await initiateFeePayment({
      provider: input.provider,
      reference,
      amount: input.amount,
      email,
      name: `${student.first_name} ${student.last_name}'s parent`,
      phone: input.phone,
      network: input.network,
      callbackUrl: input.provider === "paystack" ? `${origin}/parent/pay/callback` : `${origin}/api/webhooks/hubtel?secret=${process.env.HUBTEL_CALLBACK_SECRET ?? ""}`,
      school: cfg,
      description: `School fees for ${student.first_name} ${student.last_name}`,
    });
    if (started.providerReference) {
      await admin.from("online_fee_payments").update({ provider_reference: started.providerReference }).eq("reference", reference);
    }
    revalidatePath(`/parent/children/${student.id}`);
    return { reference, redirectUrl: started.redirectUrl, instructions: started.instructions };
  } catch (e) {
    await admin.rpc("fail_online_fee_payment", { p_reference: reference, p_reason: e instanceof Error ? e.message : "Could not start", p_raw: {} as never });
    return { error: e instanceof Error ? e.message : "Could not start the payment" };
  }
}

/** "Check status" for a payment the parent started (Hubtel prompt, or returning from Paystack). */
export async function checkFeePaymentAction(reference: string): Promise<SettleOutcome> {
  const supabase = await createClient();
  // RLS: a parent can only see their own payment rows.
  const { data: row } = await supabase.from("online_fee_payments").select("student_id").eq("reference", reference).maybeSingle<{ student_id: string }>();
  if (!row) return { status: "unknown" };
  const outcome = await settleFeePayment(reference);
  revalidatePath(`/parent/children/${row.student_id}`);
  return outcome;
}

/** School setup for online payments. Admins only. */
export async function saveOnlinePaymentSettingsAction(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again" };
  const { data: profile } = await supabase.from("profiles").select("role, school_id").eq("id", user.id).single<{ role: never; school_id: string | null }>();
  if (!profile?.school_id || !(ADMIN_ROLES as string[]).includes(profile.role as string)) return { error: "Only administrators can change this" };

  const clean = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };
  const sub = clean("paystackSubaccountCode");
  const pos = clean("hubtelPosId");
  if (sub && !/^ACCT_[A-Za-z0-9]+$/.test(sub)) return { error: "A Paystack subaccount code looks like ACCT_xxxxxxxx" };
  if (pos && !/^[0-9]{4,20}$/.test(pos)) return { error: "A Hubtel POS ID is a number" };
  const enabled = formData.get("enabled") === "on";
  if (enabled && !sub && !pos) return { error: "Add a Paystack subaccount or a Hubtel POS ID before turning online payments on" };

  const { error } = await supabase
    .from("schools")
    .update({ online_payments_enabled: enabled, paystack_subaccount_code: sub, hubtel_pos_id: pos })
    .eq("id", profile.school_id);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return {};
}
