import type { LucideIcon } from "lucide-react";
import {
  Users,
  UserPlus,
  CalendarCheck,
  GraduationCap,
  Clock,
  Wallet,
  Banknote,
  Contact,
  BookOpen,
  UserCog,
  Library,
  Bus,
  Boxes,
  BedDouble,
  HeartPulse,
  MessageSquare,
  BarChart3,
  LineChart,
  Sparkles,
} from "lucide-react";

export type FeatureStatus = "live" | "partial" | "planned";

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  live: "Available now",
  partial: "Partially available",
  planned: "On our roadmap",
};

export interface FeatureDetail {
  slug: string;
  icon: LucideIcon;
  title: string;
  tagline: string;
  status: FeatureStatus;
  statusNote?: string;
  bullets: string[];
}

export const FEATURES_DATA: FeatureDetail[] = [
  {
    slug: "student-information-system",
    icon: Users,
    title: "Student Information System",
    tagline:
      "A single, searchable record for every student — bio data, guardians, documents, and history.",
    status: "live",
    bullets: [
      "Full student profiles with guardian and contact details",
      "Fast search and filtering by name, class, or status",
      "Class assignment and enrollment status tracking",
      "Every record scoped to your school only, enforced at the database level",
    ],
  },
  {
    slug: "admissions",
    icon: UserPlus,
    title: "Admissions",
    tagline:
      "Take applications online and turn accepted candidates into enrolled students in a click.",
    status: "partial",
    statusNote:
      "Online application forms, the review workflow, and one-click conversion to an enrolled student are live. Applicant-facing status tracking and automated communication are on the roadmap.",
    bullets: [
      "Online application forms for prospective students",
      "Application review and approval workflow",
      "One-click conversion from applicant to enrolled student",
      "Applicant communication and status tracking",
    ],
  },
  {
    slug: "attendance",
    icon: CalendarCheck,
    title: "Attendance",
    tagline: "Mark daily attendance by class and see patterns before they become problems.",
    status: "planned",
    bullets: [
      "Daily attendance by class and by subject period",
      "Automatic flags for repeated or unexplained absences",
      "Attendance reports by student, class, or term",
      "Alerts to parents when a student is marked absent",
    ],
  },
  {
    slug: "academic-management",
    icon: GraduationCap,
    title: "Academic Management",
    tagline: "Classes, streams, subjects, and continuous assessment, organized by term and year.",
    status: "partial",
    statusNote: "Classes and streams are live today. Subjects, terms, and continuous assessment are on the roadmap.",
    bullets: [
      "Classes and streams, with class-teacher assignment",
      "Subject catalog per class and department",
      "Academic years and terms configuration",
      "Continuous assessment and grade tracking",
    ],
  },
  {
    slug: "timetable",
    icon: Clock,
    title: "Timetable",
    tagline: "Build weekly class and teacher timetables without spreadsheet chaos.",
    status: "planned",
    bullets: [
      "Drag-and-drop weekly timetable builder",
      "Automatic clash detection for teachers and rooms",
      "Per-class and per-teacher timetable views",
      "Printable and shareable timetable exports",
    ],
  },
  {
    slug: "finance",
    icon: Wallet,
    title: "Finance",
    tagline:
      "Fee structures, invoices, and payment tracking with a clear view of outstanding balances.",
    status: "planned",
    bullets: [
      "Fee categories and structures by class or program",
      "Invoices and receipts for every payment",
      "Outstanding balance tracking per student",
      "Scholarships, discounts, and installment plans",
    ],
  },
  {
    slug: "payroll",
    icon: Banknote,
    title: "Payroll",
    tagline: "Pay teaching and non-teaching staff accurately, on time, every time.",
    status: "planned",
    bullets: [
      "Staff salary structures and deductions",
      "Monthly payroll runs with payslips",
      "Leave and attendance-linked pay adjustments",
      "Payroll reports for accounting and compliance",
    ],
  },
  {
    slug: "parent-portal",
    icon: Contact,
    title: "Parent Portal",
    tagline: "Parents see attendance, results, fees, and announcements without calling the office.",
    status: "planned",
    bullets: [
      "Real-time attendance and result visibility",
      "Fee balances and online payment",
      "Direct messages with teachers and the school office",
      "School announcements and calendar",
    ],
  },
  {
    slug: "student-portal",
    icon: Users,
    title: "Student Portal",
    tagline: "Students check their timetable, assignments, and results from any device.",
    status: "planned",
    bullets: [
      "Personal timetable and assignment view",
      "Homework submission",
      "Exam results and report card access",
      "School announcements",
    ],
  },
  {
    slug: "teacher-portal",
    icon: UserCog,
    title: "Teacher Portal",
    tagline: "Teachers take attendance, enter grades, and manage their classes in one place.",
    status: "planned",
    bullets: [
      "Class attendance entry",
      "Gradebook and continuous assessment entry",
      "Assignment and homework distribution",
      "Class lists and student profiles for assigned classes",
    ],
  },
  {
    slug: "library",
    icon: Library,
    title: "Library",
    tagline: "Track your book catalog, loans, returns, and overdue fines.",
    status: "planned",
    bullets: [
      "Searchable book catalog with categories",
      "Borrow and return tracking per student",
      "Automatic overdue fine calculation",
      "Library usage and inventory reports",
    ],
  },
  {
    slug: "transport",
    icon: Bus,
    title: "Transport",
    tagline: "Manage vehicles, routes, and which students ride which bus.",
    status: "planned",
    bullets: [
      "Vehicle and driver records",
      "Route planning and stop assignment",
      "Student-to-bus allocation",
      "Fuel and maintenance logs",
    ],
  },
  {
    slug: "inventory",
    icon: Boxes,
    title: "Inventory",
    tagline: "Keep track of furniture, lab equipment, and school assets.",
    status: "planned",
    bullets: [
      "Asset catalog with categories and locations",
      "Stock levels and low-stock alerts",
      "Purchase and supplier records",
      "Maintenance scheduling for equipment",
    ],
  },
  {
    slug: "hostel",
    icon: BedDouble,
    title: "Hostel",
    tagline: "Room and bed allocation for boarding schools, with visitor logs.",
    status: "planned",
    bullets: [
      "Room and bed allocation per student",
      "Occupancy tracking across hostels",
      "Visitor sign-in and sign-out logs",
      "Inspection and maintenance records",
    ],
  },
  {
    slug: "clinic",
    icon: HeartPulse,
    title: "Clinic",
    tagline: "Log clinic visits, medication, and emergency contacts for every student.",
    status: "planned",
    bullets: [
      "Clinic visit and treatment logs",
      "Medication and allergy records",
      "Emergency contact access for staff",
      "Health reports for parents and administrators",
    ],
  },
  {
    slug: "communication",
    icon: MessageSquare,
    title: "Communication",
    tagline: "Announcements, circulars, and alerts that actually reach parents.",
    status: "planned",
    bullets: [
      "School-wide and class-level announcements",
      "SMS, email, and in-app notifications",
      "Emergency alert broadcasts",
      "Delivery and read tracking",
    ],
  },
  {
    slug: "reports",
    icon: BarChart3,
    title: "Reports",
    tagline: "Generate attendance, academic, and financial reports as PDF or Excel.",
    status: "planned",
    bullets: [
      "Attendance, academic, and financial report templates",
      "PDF and Excel export",
      "Scheduled and on-demand generation",
      "Government/GES-formatted reports",
    ],
  },
  {
    slug: "analytics",
    icon: LineChart,
    title: "Analytics",
    tagline: "See enrollment trends, pass rates, and fee collection at a glance.",
    status: "planned",
    bullets: [
      "Enrollment and growth trends over time",
      "Pass rate and academic performance analysis",
      "Fee collection and outstanding balance dashboards",
      "Custom date-range comparisons",
    ],
  },
  {
    slug: "ai-insights",
    icon: Sparkles,
    title: "AI Insights",
    tagline: "AI-assisted report comments and performance analysis.",
    status: "planned",
    statusNote: "An early idea, not yet in development.",
    bullets: [
      "AI-drafted report card comments for teacher review",
      "Early-warning flags for at-risk student performance",
      "Attendance pattern predictions",
      "Automated fee payment reminders",
    ],
  },
];

export function getFeatureBySlug(slug: string): FeatureDetail | undefined {
  return FEATURES_DATA.find((f) => f.slug === slug);
}
