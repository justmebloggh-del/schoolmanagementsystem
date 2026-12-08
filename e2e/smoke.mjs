import { chromium } from "@playwright/test";
const out = process.argv[2];
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto("http://localhost:3002/sign-in");
await page.fill('input[name="email"]', "demo.head@gaffer.local");
await page.fill('input[name="password"]', "Gaffer-demo-2026");
await page.click('button[type="submit"]');
await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 }).catch(() => {});
console.log("after sign-in:", new URL(page.url()).pathname);
for (const p of ["/dashboard", "/finance/proofs", "/incidents", "/exeats", "/admissions/waitlist", "/enrolment-checklist", "/staff-attendance", "/staff?group=teaching", "/students"]) {
  const res = await page.goto("http://localhost:3002" + p, { waitUntil: "networkidle" });
  const h1 = await page.locator("h1").first().textContent().catch(() => null);
  const body = (await page.locator("body").innerText()).slice(0, 4000);
  const bad = /error|failed|does not exist|relation/i.test(body) ? " [ERROR TEXT]" : "";
  console.log(res?.status(), p, "→", new URL(page.url()).pathname, "|", h1?.trim(), bad);
  await page.screenshot({ path: `${out}/e2e-${p.replace(/[^a-z]/gi, "_")}.png` });
}
console.log("page errors:", errors.length ? errors : "none");
await browser.close();
