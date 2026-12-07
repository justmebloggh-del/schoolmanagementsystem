import { AlertTriangle, Check, Clock, Stethoscope, UserX, X } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUSES = {
  paid: { label: "Paid", icon: Check, cls: "bg-green-100 text-green-800" },
  proof: { label: "Proof to confirm", icon: Clock, cls: "bg-accent text-accent-foreground" },
  overdue: { label: "Overdue", icon: AlertTriangle, cls: "bg-danger-bg text-danger" },
  present: { label: "Present", icon: Check, cls: "bg-green-100 text-green-800" },
  absent: { label: "Absent", icon: UserX, cls: "bg-danger-bg text-danger" },
  late: { label: "Late", icon: Clock, cls: "bg-gold-100 text-gold-700" },
  sick: { label: "Sick", icon: Stethoscope, cls: "bg-gold-100 text-gold-700" },
  rejected: { label: "Rejected", icon: X, cls: "bg-danger-bg text-danger" },
} as const;

export type StatusKey = keyof typeof STATUSES;

/** Always an icon plus a word, never colour alone. */
export function StatusBadge({ status, className }: { status: StatusKey; className?: string }) {
  const { label, icon: Icon, cls } = STATUSES[status];
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1 rounded-full px-2.5 text-sm font-medium", cls, className)}>
      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  );
}
