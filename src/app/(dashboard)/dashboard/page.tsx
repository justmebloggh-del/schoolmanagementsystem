import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Users,
  School,
  UserCog,
  Clock,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/dashboard/page-header";
import { STAFF_ROLES, ADMIN_ROLES } from "@/lib/roles";
import type { Role } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, schools(name, subscription_plan, trial_ends_at)")
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: string;
      schools: { name: string; subscription_plan: string; trial_ends_at: string | null } | null;
    }>();

  const isAdmin = ADMIN_ROLES.includes((profile?.role ?? "") as Role);

  const [
    studentsCount,
    classesCount,
    staffCount,
    pendingCount,
    recentStudents,
    unassignedStudentsCount,
    teacherlessClassesCount,
    applicationsCount,
  ] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("classes").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("role", STAFF_ROLES),
    isAdmin
      ? supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("is_active", false)
      : Promise.resolve({ count: 0 }),
    supabase
      .from("students")
      .select("id, first_name, last_name, admission_date, classes(name)")
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<
        { id: string; first_name: string; last_name: string; admission_date: string; classes: { name: string } | null }[]
      >(),
    isAdmin
      ? supabase
          .from("students")
          .select("id", { count: "exact", head: true })
          .is("class_id", null)
          .eq("status", "active")
      : Promise.resolve({ count: 0 }),
    isAdmin
      ? supabase
          .from("classes")
          .select("id", { count: "exact", head: true })
          .is("class_teacher_id", null)
      : Promise.resolve({ count: 0 }),
    isAdmin
      ? supabase.from("admissions").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
  ]);

  const school = profile?.schools ?? null;

  const checklist = [
    {
      label: "Create your first class",
      done: (classesCount.count ?? 0) > 0,
      href: "/classes",
    },
    {
      label: "Admit your first student",
      done: (studentsCount.count ?? 0) > 0,
      href: "/students/new",
    },
    {
      label: "Invite your staff to join",
      done: (staffCount.count ?? 0) > 1,
      href: "/settings",
    },
    {
      label: "Share your application link with families",
      done: (applicationsCount.count ?? 0) > 0,
      href: "/settings",
    },
  ];
  const showChecklist = isAdmin && checklist.some((item) => !item.done);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={`Welcome, ${profile?.full_name ?? "there"}`}
        description={school?.name}
        actions={
          <Button
            nativeButton={false}
            render={
              <Link href="/students/new">
                <Plus className="h-4 w-4" /> Add Student
              </Link>
            }
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Students" value={studentsCount.count ?? 0} />
        <StatCard icon={School} label="Classes" value={classesCount.count ?? 0} />
        <StatCard icon={UserCog} label="Staff" value={staffCount.count ?? 0} />
        {isAdmin && (
          <StatCard
            icon={Clock}
            label="Pending approvals"
            value={pendingCount.count ?? 0}
            href="/settings"
            highlight={(pendingCount.count ?? 0) > 0}
          />
        )}
      </div>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>What needs your attention today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <TodoRow
              count={pendingCount.count ?? 0}
              label="pending join request"
              labelPlural="pending join requests"
              href="/settings"
            />
            <TodoRow
              count={unassignedStudentsCount.count ?? 0}
              label="active student without a class"
              labelPlural="active students without a class"
              href="/students?unassigned=1"
            />
            <TodoRow
              count={teacherlessClassesCount.count ?? 0}
              label="class without a class teacher"
              labelPlural="classes without a class teacher"
              href="/classes"
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recently admitted students</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/students">View all</Link>}
          />
        </CardHeader>
        <CardContent>
          {recentStudents.data && recentStudents.data.length > 0 ? (
            <ul className="divide-y">
              {recentStudents.data.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-medium">
                    {s.first_name} {s.last_name}
                  </span>
                  <span className="text-muted-foreground">{s.classes?.name ?? "Unassigned"}</span>
                  <span className="text-muted-foreground">
                    {new Date(s.admission_date).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No students yet.{" "}
              <Link href="/students/new" className="text-primary underline">
                Add your first student
              </Link>
              .
            </p>
          )}
        </CardContent>
      </Card>

      {showChecklist && (
        <Card>
          <CardHeader>
            <CardTitle>Getting started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {checklist.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-2.5 rounded-md p-1.5 text-sm hover:bg-muted"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-700" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className={item.done ? "text-muted-foreground line-through" : ""}>
                  {item.label}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TodoRow({
  count,
  label,
  labelPlural,
  href,
}: {
  count: number;
  label: string;
  labelPlural: string;
  href: string;
}) {
  if (count === 0) {
    return (
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <CheckCircle2 className="h-4 w-4 text-green-700" />
        No {labelPlural}
      </div>
    );
  }

  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-md p-1.5 text-sm hover:bg-muted"
    >
      <AlertTriangle className="h-4 w-4 text-accent" />
      <span>
        <span className="font-medium">{count}</span> {count === 1 ? label : labelPlural}
      </span>
    </Link>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  highlight,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  href?: string;
  highlight?: boolean;
}) {
  const content = (
    <Card className={highlight ? "border-accent" : undefined}>
      <CardContent className="flex items-center gap-4 pt-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-2xl font-semibold">{value}</div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {label}
            {highlight && (
              <Badge variant="secondary" className="bg-accent/20 text-accent">
                Action needed
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
