import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALLOWED_PAIRS, FORBIDDEN_PAIRS, PALETTE, contrast } from "../design-tokens";

describe("design tokens", () => {
  it.each(ALLOWED_PAIRS)("$fg on $bg meets its minimum ($use)", ({ fg, bg, min }) => {
    expect(contrast(PALETTE[fg], PALETTE[bg])).toBeGreaterThanOrEqual(min);
  });

  it("forbidden pairs really are below AA for text", () => {
    for (const p of FORBIDDEN_PAIRS) expect(contrast(PALETTE[p.fg], PALETTE[p.bg])).toBeLessThan(4.5);
  });

  it("globals.css defines every palette colour with the same hex", () => {
    const css = readFileSync("src/app/globals.css", "utf8").toLowerCase();
    for (const [key, hex] of Object.entries(PALETTE)) {
      expect(css, `--${key}`).toContain(`--${key}: ${hex.toLowerCase()}`);
    }
  });
});
