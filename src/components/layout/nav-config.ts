import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Contact,
  School,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  FileText,
  ClipboardList,
  GraduationCap,
  Wallet,
  Banknote,
  Library,
  Bus,
  Boxes,
  BedDouble,
  HeartPulse,
  MessageSquare,
  Calendar,
  BarChart3,
  Settings,
  CreditCard,
  LifeBuoy,
} from "lucide-react";

export interface NavChild {
  label: string;
  /** May carry a query string (e.g. "/staff?group=teaching"). */
  href: string;
}

export interface NavItem {
  label: string;
  /** Own page, or the first child's page when `children` is set. */
  href: string;
  icon: LucideIcon;
  children?: NavChild[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// One home for every page: related pages are children of a single parent, and
// nothing appears twice. Pages that only exist as a filter of another page
// (teachers = staff filtered by role) are a child link with a query, not a
// separate route.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "People",
    items: [
      { label: "Students", href: "/students", icon: Users },
      {
        label: "Admissions",
        href: "/admissions",
        icon: UserPlus,
        children: [
          { label: "Applications", href: "/admissions" },
          { label: "Waitlist", href: "/admissions/waitlist" },
          { label: "Enrolment checklist", href: "/enrolment-checklist" },
        ],
      },
      {
        label: "Staff",
        href: "/staff",
        icon: Contact,
        children: [
          { label: "Directory", href: "/staff" },
          { label: "Teachers", href: "/staff?group=teaching" },
          { label: "Clock-in and documents", href: "/staff-attendance" },
          { label: "Leave and reports", href: "/approvals" },
        ],
      },
    ],
  },
  {
    label: "Academics",
    items: [
      { label: "Classes", href: "/classes", icon: School },
      { label: "Subjects", href: "/subjects", icon: BookOpen },
      { label: "Timetable", href: "/timetable", icon: CalendarClock },
      {
        label: "Attendance",
        href: "/attendance",
        icon: CalendarCheck,
        children: [
          { label: "Daily register", href: "/attendance" },
          { label: "Term totals", href: "/attendance/term-totals" },
        ],
      },
      {
        label: "Examinations",
        href: "/examinations",
        icon: FileText,
        children: [
          { label: "Exams", href: "/examinations" },
          { label: "Score entry", href: "/examinations/scores" },
        ],
      },
      { label: "Assignments", href: "/assignments", icon: ClipboardList },
      {
        label: "Report cards",
        href: "/report-cards",
        icon: GraduationCap,
        children: [
          { label: "Reports", href: "/report-cards" },
          { label: "Remarks", href: "/report-cards/remarks" },
        ],
      },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        label: "Fees",
        href: "/finance",
        icon: Wallet,
        children: [
          { label: "Fee structures and payments", href: "/finance" },
          { label: "Proof of payment", href: "/finance/proofs" },
        ],
      },
      { label: "Payroll", href: "/payroll", icon: Banknote },
    ],
  },
  {
    label: "Campus life",
    items: [
      {
        label: "Boarding",
        href: "/hostel",
        icon: BedDouble,
        children: [
          { label: "Hostels", href: "/hostel" },
          { label: "Exeats", href: "/exeats" },
        ],
      },
      {
        label: "Health and safety",
        href: "/health-centre",
        icon: HeartPulse,
        children: [
          { label: "Health centre", href: "/health-centre" },
          { label: "Incidents", href: "/incidents" },
        ],
      },
      { label: "Library", href: "/library", icon: Library },
      { label: "Transport", href: "/transport", icon: Bus },
      { label: "Inventory", href: "/inventory", icon: Boxes },
    ],
  },
  {
    label: "Engage",
    items: [
      { label: "Communication", href: "/communication", icon: MessageSquare },
      { label: "Calendar", href: "/calendar", icon: Calendar },
      { label: "Reports", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Settings",
        href: "/settings",
        icon: Settings,
        children: [
          { label: "School profile", href: "/settings" },
          { label: "Security", href: "/settings/security" },
        ],
      },
      { label: "Subscription", href: "/billing", icon: CreditCard },
      { label: "Support", href: "/support", icon: LifeBuoy },
    ],
  },
];

function split(href: string): { path: string; query: URLSearchParams } {
  const [path, qs] = href.split("?");
  return { path, query: new URLSearchParams(qs ?? "") };
}

/**
 * Which nav link is current? The most specific match wins, so
 * /admissions/waitlist highlights Waitlist only, not Applications, and
 * /staff?group=teaching highlights Teachers, not Directory.
 */
export function findActiveHref(pathname: string, search: URLSearchParams): string | null {
  let best: { href: string; score: number } | null = null;
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const links = item.children ?? [{ label: item.label, href: item.href }];
      for (const link of links) {
        const { path, query } = split(link.href);
        if (!(pathname === path || pathname.startsWith(path + "/"))) continue;
        let queryOk = true;
        for (const [k, v] of query) if (search.get(k) !== v) queryOk = false;
        if (!queryOk) continue;
        const score = path.length * 10 + [...query].length;
        if (!best || score > best.score) best = { href: link.href, score };
      }
    }
  }
  return best?.href ?? null;
}
