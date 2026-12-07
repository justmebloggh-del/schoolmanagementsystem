import { describe, expect, it } from "vitest";
import { NAV_GROUPS, findActiveHref } from "@/components/layout/nav-config";

const q = (s = "") => new URLSearchParams(s);

describe("sidebar", () => {
  it("highlights only the most specific link", () => {
    expect(findActiveHref("/admissions/waitlist", q())).toBe("/admissions/waitlist");
    expect(findActiveHref("/admissions", q())).toBe("/admissions");
    expect(findActiveHref("/finance/proofs", q())).toBe("/finance/proofs");
    expect(findActiveHref("/finance/receipts/abc", q())).toBe("/finance");
  });
  it("tells Teachers apart from the Staff directory", () => {
    expect(findActiveHref("/staff", q())).toBe("/staff");
    expect(findActiveHref("/staff", q("group=teaching"))).toBe("/staff?group=teaching");
    expect(findActiveHref("/staff/123", q())).toBe("/staff");
  });
  it("lists every destination once", () => {
    const hrefs = NAV_GROUPS.flatMap((g) => g.items.flatMap((i) => (i.children ? i.children.map((c) => c.href) : [i.href])));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
  it("has no link to removed pages", () => {
    const hrefs = JSON.stringify(NAV_GROUPS);
    expect(hrefs).not.toContain('"/parents"');
    expect(hrefs).not.toContain('"/teachers"');
  });
});
