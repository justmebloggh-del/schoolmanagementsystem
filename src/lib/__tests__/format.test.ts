import { describe, expect, it } from "vitest";
import { formatDate, fullName } from "../format";

describe("format", () => {
  it("formats date-only values as DD MMM YYYY", () => {
    expect(formatDate("2026-03-05")).toBe("05 Mar 2026");
  });
  it("handles missing values", () => {
    expect(formatDate(null)).toBe("—");
    expect(fullName(null)).toBe("—");
  });
});
