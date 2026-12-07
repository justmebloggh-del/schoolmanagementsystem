import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { allocate, balanceOf, creditOf, formatGHS, runningBalances, toPesewas } from "../money";

describe("money", () => {
  it("converts cedis to integer pesewas without float drift", () => {
    expect(toPesewas(0.1 + 0.2)).toBe(30);
    expect(toPesewas("1234.56")).toBe(123456);
  });

  it("formats in GH₵", () => {
    expect(formatGHS(123456)).toContain("GH₵");
  });

  it("balance + credit are consistent for any invoice and payment total", () => {
    fc.assert(
      fc.property(fc.nat(10_000_000), fc.nat(10_000_000), (inv, paid) => {
        const b = balanceOf(inv, paid);
        const c = creditOf(inv, paid);
        expect(b).toBeGreaterThanOrEqual(0);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(b * c).toBe(0);
        expect(inv - paid).toBe(b - c);
      }),
    );
  });

  it("running balance never increases as payments are added", () => {
    fc.assert(
      fc.property(fc.nat(1_000_000), fc.array(fc.nat(500_000), { maxLength: 20 }), (inv, pays) => {
        const rb = runningBalances(inv, pays);
        for (let i = 1; i < rb.length; i++) expect(rb[i]).toBeLessThanOrEqual(rb[i - 1]);
      }),
    );
  });

  it("allocate always sums exactly to the total", () => {
    fc.assert(
      fc.property(fc.nat(10_000_000), fc.array(fc.integer({ min: 1, max: 1000 }), { minLength: 1, maxLength: 12 }), (total, w) => {
        const shares = allocate(total, w);
        expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
        expect(shares.every((s) => Number.isInteger(s) && s >= 0)).toBe(true);
      }),
    );
  });
});
