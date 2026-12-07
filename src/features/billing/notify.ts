import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/notify/email";
import { ADMIN_ROLES } from "@/lib/roles";
import type { NotificationCategory } from "@/types/database";

// Writes an in-app notification for every admin in the school, and best-
// effort emails them too (a no-op today unless RESEND_API_KEY is set — see
// lib/notify/email.ts). The in-app row is the reliable part; email is a
// bonus that activates itself once a provider is configured.
export async function notifySchoolAdmins(
  schoolId: string,
  input: { category: NotificationCategory; title: string; body: string },
) {
  const admin = createAdminClient();

  await admin.from("notifications").insert({
    school_id: schoolId,
    profile_id: null,
    category: input.category,
    title: input.title,
    body: input.body,
  });

  const { data: admins } = await admin
    .from("profiles")
    .select("id")
    .eq("school_id", schoolId)
    .eq("is_active", true)
    .in("role", ADMIN_ROLES)
    .returns<{ id: string }[]>();

  await Promise.all(
    (admins ?? []).map(async (a) => {
      const { data } = await admin.auth.admin.getUserById(a.id);
      if (data.user?.email) {
        await sendEmail(data.user.email, input.title, input.body);
      }
    }),
  );
}

export async function logBillingEvent(
  schoolId: string,
  eventType: string,
  payload: Record<string, unknown> = {},
) {
  const admin = createAdminClient();
  await admin.from("billing_events").insert({
    school_id: schoolId,
    event_type: eventType,
    payload,
  });
}
