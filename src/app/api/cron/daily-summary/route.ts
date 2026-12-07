import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifySchoolAdmins } from "@/features/billing/notify";

// Vercel Cron sends GET with `Authorization: Bearer $CRON_SECRET`.
// Work is batched by school and idempotent per day, so a retry or a second
// invocation never sends a school's summary twice. Keep each run short:
// BATCH schools per call; the cron fires again the next day for the rest, and
// a manual re-run with ?offset=N continues a large backlog.
const BATCH = 50;
const TITLE = "Daily summary";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const offset = Number(new URL(request.url).searchParams.get("offset") ?? 0) || 0;
  const admin = createAdminClient();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Accra" }); // YYYY-MM-DD
  const dayStartUtc = `${today}T00:00:00.000Z`; // Accra is UTC+0 year-round

  const { data: schools } = await admin
    .from("schools")
    .select("id, name")
    .is("deleted_at", null)
    .order("created_at")
    .range(offset, offset + BATCH - 1)
    .returns<{ id: string; name: string }[]>();

  let sent = 0;
  let skipped = 0;
  for (const school of schools ?? []) {
    const { count: already } = await admin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("school_id", school.id)
      .eq("title", TITLE)
      .gte("created_at", dayStartUtc);
    if ((already ?? 0) > 0) {
      skipped++;
      continue;
    }

    const [att, pay, apps, leave] = await Promise.all([
      admin.from("attendance_records").select("status").eq("school_id", school.id).eq("date", today).returns<{ status: string }[]>(),
      admin.from("fee_payments").select("amount").eq("school_id", school.id).eq("paid_on", today).returns<{ amount: number }[]>(),
      admin.from("admissions").select("id", { count: "exact", head: true }).eq("school_id", school.id).eq("status", "pending"),
      admin.from("leave_requests").select("id", { count: "exact", head: true }).eq("school_id", school.id).eq("status", "approved").lte("start_date", today).gte("end_date", today),
    ]);

    const marks = att.data ?? [];
    const count = (s: string) => marks.filter((m) => m.status === s).length;
    const collected = (pay.data ?? []).reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0) / 100;

    const body = [
      `Attendance: ${count("present")} present, ${count("absent")} absent, ${count("late")} late (${marks.length} marked).`,
      `Fees: GH₵${collected.toFixed(2)} received today in ${(pay.data ?? []).length} payment(s).`,
      `Applications: ${apps.count ?? 0} waiting for review.`,
      `Staff on approved leave today: ${leave.count ?? 0}.`,
    ].join("\n");

    await notifySchoolAdmins(school.id, { category: "system", title: TITLE, body });
    sent++;
  }

  const more = (schools?.length ?? 0) === BATCH;
  return NextResponse.json({ sent, skipped, nextOffset: more ? offset + BATCH : null });
}
