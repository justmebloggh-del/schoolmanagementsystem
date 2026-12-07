import type { Role } from "@/types/database";

// Where each role lands after sign-in. Nobody picks a dashboard manually.
// Parents route to /dashboard until the Parent Portal ships.
export function portalHomeForRole(role: Role): string {
  if (role === "super_admin") return "/super-admin";
  if (role === "student") return "/student";
  if (role === "teacher" || role === "class_teacher") return "/teacher";
  return "/dashboard";
}
