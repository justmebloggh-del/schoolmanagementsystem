import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types/database";

const NAV = [
  { href: "/super-admin", label: "Overview" },
  { href: "/super-admin/schools", label: "Schools" },
  { href: "/super-admin/billing-config", label: "Billing Config" },
  { href: "/super-admin/audit", label: "Audit Log" },
];

// Platform-operator workspace: revenue and portfolio visibility across
// every school, not just one tenant. Only role='super_admin' — a global
// role, not scoped to any school — can reach it.
export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: Role }>();

  if (profile?.role !== "super_admin") redirect("/portal");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-background px-6 py-4">
        <div className="flex items-center gap-8">
          <div>
            <div className="text-base font-bold text-primary">Gaffer</div>
            <p className="text-xs text-muted-foreground">Platform Operations</p>
          </div>
          <nav className="flex gap-1">
            {NAV.map((item) => (
              <Button
                key={item.href}
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href={item.href}>{item.label}</Link>}
              />
            ))}
          </nav>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </header>
      <main className="flex-1 bg-muted/20 p-6">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
