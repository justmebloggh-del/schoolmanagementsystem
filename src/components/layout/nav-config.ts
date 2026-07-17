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
      { label: "Parents", href: "/parents", icon: Contact, built: false },
    ],
  },
  {
    label: "Academics",
    items: [
      { label: "Classes", href: "/classes", icon: School, built: true },
      { label: "Subjects", href: "/subjects", icon: BookOpen, built: true },
      { label: "Attendance", href: "/attendance", icon: CalendarCheck, built: false },
      { label: "Examinations", href: "/examinations", icon: FileText, built: false },
      { label: "Assignments", href: "/assignments", icon: ClipboardList, built: false },
      { label: "Report Cards", href: "/report-cards", icon: GraduationCap, built: false },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Fees", href: "/finance", icon: Wallet, built: false },
      { label: "Payroll", href: "/payroll", icon: Banknote, built: false },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Library", href: "/library", icon: Library, built: false },
      { label: "Transport", href: "/transport", icon: Bus, built: false },
      { label: "Inventory", href: "/inventory", icon: Boxes, built: false },
      { label: "Hostel", href: "/hostel", icon: BedDouble, built: false },
      { label: "Health Centre", href: "/health-centre", icon: HeartPulse, built: false },
    ],
  },
  {
    label: "Engage",
    items: [
      { label: "Communication", href: "/communication", icon: MessageSquare, built: false },
      { label: "Calendar", href: "/calendar", icon: Calendar, built: false },
      { label: "Reports", href: "/reports", icon: BarChart3, built: false },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Settings", href: "/settings", icon: Settings, built: true },
      { label: "Billing", href: "/billing", icon: CreditCard, built: false },
      { label: "Support", href: "/support", icon: LifeBuoy, built: false },
    ],
  },
];
