import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  UserCog,
  Contact,
  School,
  BookOpen,
  CalendarCheck,
  FileText,
  ClipboardCheck,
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

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  built: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, built: true }],
  },
  {
    label: "People",
    items: [
      { label: "Students", href: "/students", icon: Users, built: true },
      { label: "Admissions", href: "/admissions", icon: UserPlus, built: true },
      { label: "Teachers", href: "/teachers", icon: UserCog, built: true },
      { label: "Staff", href: "/staff", icon: Contact, built: true },
      { label: "Approvals", href: "/approvals", icon: ClipboardCheck, built: true },
      { label: "Parents", href: "/parents", icon: Contact, built: false },
    ],
  },
  {
    label: "Academics",
    items: [
      { label: "Classes", href: "/classes", icon: School, built: true },
      { label: "Subjects", href: "/subjects", icon: BookOpen, built: true },
      { label: "Attendance", href: "/attendance", icon: CalendarCheck, built: true },
      { label: "Examinations", href: "/examinations", icon: FileText, built: true },
      { label: "Assignments", href: "/assignments", icon: ClipboardList, built: true },
      { label: "Report Cards", href: "/report-cards", icon: GraduationCap, built: true },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Fees", href: "/finance", icon: Wallet, built: true },
      { label: "Payroll", href: "/payroll", icon: Banknote, built: true },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Library", href: "/library", icon: Library, built: true },
      { label: "Transport", href: "/transport", icon: Bus, built: true },
      { label: "Inventory", href: "/inventory", icon: Boxes, built: true },
      { label: "Hostel", href: "/hostel", icon: BedDouble, built: true },
      { label: "Health Centre", href: "/health-centre", icon: HeartPulse, built: true },
    ],
  },
  {
    label: "Engage",
    items: [
      { label: "Communication", href: "/communication", icon: MessageSquare, built: true },
      { label: "Calendar", href: "/calendar", icon: Calendar, built: true },
      { label: "Reports", href: "/reports", icon: BarChart3, built: true },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Settings", href: "/settings", icon: Settings, built: true },
      { label: "Billing", href: "/billing", icon: CreditCard, built: true },
      { label: "Support", href: "/support", icon: LifeBuoy, built: true },
    ],
  },
];
