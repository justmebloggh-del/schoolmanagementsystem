import { describe, expect, it } from "vitest";
import { ADMIN_ROLES, ASSIGNABLE_STAFF_ROLES, ROLE_LABELS, STAFF_ROLES, TEACHING_ROLES } from "../roles";

describe("role matrix", () => {
  it("every role has a label", () => {
    for (const r of [...STAFF_ROLES, ...ADMIN_ROLES, ...TEACHING_ROLES]) expect(ROLE_LABELS[r]).toBeTruthy();
  });
  it("owners and super admins can never be assigned through the staff module", () => {
    expect(ASSIGNABLE_STAFF_ROLES).not.toContain("school_owner");
    expect(ASSIGNABLE_STAFF_ROLES).not.toContain("super_admin" as never);
  });
  it("teaching roles are not admin roles", () => {
    for (const r of TEACHING_ROLES) expect(ADMIN_ROLES).not.toContain(r);
  });
  it("parents and students are not staff", () => {
    expect(STAFF_ROLES).not.toContain("parent");
    expect(STAFF_ROLES).not.toContain("student");
  });
});
