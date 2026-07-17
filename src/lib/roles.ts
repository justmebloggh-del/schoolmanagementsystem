import type { Role } from "@/types/database";

export const STAFF_ROLES: Role[] = [
  "school_owner",
  "headmaster",
  "assistant_headmaster",
  "administrator",
  "accountant",
  "teacher",
  "class_teacher",
  "receptionist",
  "librarian",
  "transport_officer",
  "nurse",
  "store_keeper",
  "security",
];

export const TEACHING_ROLES: Role[] = ["teacher", "class_teacher"];

export const ADMIN_ROLES: Role[] = ["school_owner", "headmaster", "assistant_headmaster", "administrator"];

// Roles an admin can assign to a staff member through the Staff module.
// Excludes school_owner/super_admin — matches the DB trigger that blocks
// escalating a profile's role to either through a plain update.
export const ASSIGNABLE_STAFF_ROLES: Role[] = STAFF_ROLES.filter((r) => r !== "school_owner");

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  school_owner: "School Owner",
  headmaster: "Headmaster",
  assistant_headmaster: "Assistant Headmaster",
  administrator: "Administrator",
  accountant: "Accountant",
  teacher: "Teacher",
  class_teacher: "Class Teacher",
  parent: "Parent",
  student: "Student",
  receptionist: "Receptionist",
  librarian: "Librarian",
  transport_officer: "Transport Officer",
  nurse: "Nurse",
  store_keeper: "Store Keeper",
  security: "Security",
};
