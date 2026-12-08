// End-to-end: a parent pays school fees through Paystack (fake local Paystack).
// Needs: local Supabase stack, dev server on :3002 started with
//   PAYSTACK_SECRET_KEY=sk_test_fake PAYSTACK_API_BASE=http://127.0.0.1:4010
import http from "node:http";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").split("\n").filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const SITE = "http://localhost:3002";
const SECRET = "sk_test_fake";
let failures = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!ok) failures++; };

// ---- fake Paystack ------------------------------------------------------
const txns = new Map();
const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.method === "POST" && req.url === "/transaction/initialize") {
      const j = JSON.parse(body);
      txns.set(j.reference, { amount: j.amount, subaccount: j.subaccount, status: "success" });
      return res.end(JSON.stringify({ status: true, data: { authorization_url: `${SITE}/parent/pay/callback?reference=${j.reference}`, reference: j.reference } }));
    }
    const m = req.url.match(/^\/transaction\/verify\/(.+)$/);
    if (m) {
      const t = txns.get(decodeURIComponent(m[1]));
      if (!t) return res.end(JSON.stringify({ status: false, message: "Transaction not found" }));
      return res.end(JSON.stringify({ status: true, data: { status: t.status, amount: t.amount, currency: "GHS", reference: decodeURIComponent(m[1]) } }));
    }
    res.statusCode = 404; res.end("{}");
  });
});
await new Promise((r) => fake.listen(4010, r));

// ---- data ---------------------------------------------------------------
const stamp = Date.now();
const email = `e2e-owner-${stamp}@test.local`;
const { data: owner } = await admin.auth.admin.createUser({ email, password: "Test-pass-2026", email_confirm: true, user_metadata: { full_name: "E2E Head", school_name: `E2E School ${stamp}`, signup_role: "school_owner" } });
const { data: prof } = await admin.from("profiles").select("school_id").eq("id", owner.user.id).single();
const schoolId = prof.school_id;
await admin.from("schools").update({ online_payments_enabled: true, paystack_subaccount_code: "ACCT_e2etest" }).eq("id", schoolId);
await admin.from("fee_structures").insert({ school_id: schoolId, name: "Term 1 fees", amount: 500 });
const { data: kid } = await admin.from("students").insert({ school_id: schoolId, first_name: "Ama", last_name: "Mensah", student_code: `E2E-${stamp}` }).select("id").single();
const parentEmail = `e2e-parent-${stamp}@test.local`;
const { data: pu } = await admin.auth.admin.createUser({ email: parentEmail, password: "Parent-pass-2026", email_confirm: true });
await admin.from("profiles").insert({ id: pu.user.id, school_id: schoolId, role: "parent", full_name: "E2E Parent", email: parentEmail, is_active: true });
const { data: g } = await admin.from("guardians").insert({ school_id: schoolId, full_name: "E2E Parent", profile_id: pu.user.id }).select("id").single();
await admin.from("student_guardians").insert({ student_id: kid.id, guardian_id: g.id, is_primary: true });

// ---- browser: parent pays ----------------------------------------------
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`${SITE}/sign-in`);
await page.fill('input[name="email"]', parentEmail);
await page.fill('input[name="password"]', "Parent-pass-2026");
await page.click('button[type="submit"]');
await page.waitForURL(/\/parent/, { timeout: 20000 });
check("parent lands in the parent portal", new URL(page.url()).pathname === "/parent");
check("parent sees only their child", (await page.locator("body").innerText()).includes("Ama Mensah"));
check("outstanding shows GH₵ 500.00", (await page.locator("body").innerText()).includes("500.00"));

await page.goto(`${SITE}/parent/children/${kid.id}?tab=fees`);
await page.fill("#amount", "200.00");
await page.click('button:has-text("Pay now")');
await page.waitForURL(/\/parent\/pay\/callback/, { timeout: 20000 });
await page.waitForSelector("text=Payment received", { timeout: 20000 }).catch(() => {});
const body = await page.locator("body").innerText();
check("callback confirms payment received", body.includes("Payment received"));

const { data: pays } = await admin.from("fee_payments").select("id, amount, method").eq("student_id", kid.id);
check("exactly one payment recorded", pays.length === 1 && Number(pays[0].amount) === 200, JSON.stringify(pays));
const { data: rcpt } = await admin.from("receipts").select("receipt_no").eq("school_id", schoolId);
check("exactly one receipt issued", rcpt.length === 1);
const sentSubaccount = [...txns.values()][0]?.subaccount;
check("payment was routed to the school's own subaccount", sentSubaccount === "ACCT_e2etest", String(sentSubaccount));

// ---- replay: the same webhook twice, then a forged one -------------------
const ref = [...txns.keys()][0];
const evt = JSON.stringify({ event: "charge.success", data: { reference: ref, amount: 20000 } });
const sig = createHmac("sha512", SECRET).update(evt).digest("hex");
const post = (b, s) => fetch(`${SITE}/api/webhooks/paystack`, { method: "POST", body: b, headers: { "x-paystack-signature": s, "content-type": "application/json" } });
check("valid webhook accepted", (await post(evt, sig)).status === 200);
check("same webhook again accepted (idempotent)", (await post(evt, sig)).status === 200);
check("forged webhook rejected", (await post(evt, "0".repeat(128))).status === 401);
const { data: pays2 } = await admin.from("fee_payments").select("id").eq("student_id", kid.id);
check("replays did not create a second payment", pays2.length === 1);

// ---- balance and receipt -------------------------------------------------
await page.goto(`${SITE}/parent/children/${kid.id}?tab=fees`);
const fees = await page.locator("body").innerText();
check("balance now shows 300.00", fees.includes("300.00"));
await page.click("text=/No\\. 0000/");
await page.waitForURL(/\/parent\/receipts\//);
check("parent can open their receipt", (await page.locator("body").innerText()).includes("Official receipt"));

// ---- a failed payment must not be recorded ------------------------------
await page.goto(`${SITE}/parent/children/${kid.id}?tab=fees`);
const before = (await admin.from("fee_payments").select("id").eq("student_id", kid.id)).data.length;
await page.fill("#amount", "50.00");
// make the next transaction fail at the provider before the callback runs
fake.on("request", () => {});
const origSet = txns.set.bind(txns);
txns.set = (k, v) => origSet(k, { ...v, status: "failed" });
await page.click('button:has-text("Pay now")');
await page.waitForURL(/\/parent\/pay\/callback/, { timeout: 20000 });
await page.waitForSelector("text=did not go through", { timeout: 20000 }).catch(() => {});
check("failed payment shows a clear message", (await page.locator("body").innerText()).includes("did not go through"));
const after = (await admin.from("fee_payments").select("id").eq("student_id", kid.id)).data.length;
check("failed payment was not recorded as paid", after === before);

// ---- over-payment is refused -------------------------------------------
await page.goto(`${SITE}/parent/children/${kid.id}?tab=fees`);
await page.fill("#amount", "9999.00");
await page.click('button:has-text("Pay now")');
await page.waitForSelector("text=more than the outstanding balance", { timeout: 10000 }).catch(() => {});
check("paying more than the balance is refused", (await page.locator("body").innerText()).includes("more than the outstanding balance"));

await browser.close();
fake.close();
// Tidy the local test data.
// (Deleting the school itself fails: see docs/DECISIONS.md, audit triggers. It stays, named "E2E School".)
await admin.auth.admin.deleteUser(pu.user.id);
await admin.auth.admin.deleteUser(owner.user.id);
console.log(failures ? `\n${failures} CHECK(S) FAILED` : "\nALL PARENT PAYMENT CHECKS PASSED");
process.exit(failures ? 1 : 0);
