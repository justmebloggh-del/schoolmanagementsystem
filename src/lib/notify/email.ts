// Thin email-sending wrapper. Without RESEND_API_KEY configured, this is a
// deliberate no-op (logged, not thrown) — the in-app notifications table is
// the reliable channel until a real provider is wired up, matching how
// credential delivery works elsewhere in this app (print/copy today, email
// flagged as needing a provider).
export async function sendEmail(to: string, subject: string, body: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email:not-configured] to=${to} subject="${subject}"`);
    return { sent: false as const };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL ?? "billing@gaffer.app",
      to,
      subject,
      text: body,
    }),
  });

  if (!res.ok) {
    console.error(`[email:failed] to=${to} status=${res.status}`);
    return { sent: false as const };
  }
  return { sent: true as const };
}
