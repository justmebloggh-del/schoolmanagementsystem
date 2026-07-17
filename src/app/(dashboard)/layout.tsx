import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_active, schools(name)")
    .eq("id", user.id)
    .single<{
      full_name: string;
      role: string;
      is_active: boolean;
      schools: { name: string } | null;
    }>();

  if (!profile) {
    redirect("/sign-in");
  }

  if (!profile.is_active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
        <div className="w-full max-w-md space-y-4 rounded-lg border bg-background p-8 text-center shadow-sm">
          <div className="text-lg font-bold text-primary">Gaffer</div>
          <h1 className="text-xl font-semibold">Waiting for approval</h1>
          <p className="text-sm text-muted-foreground">
            Your request to join{" "}
            <span className="font-medium text-foreground">
              {profile.schools?.name ?? "this school"}
            </span>{" "}
            as {profile.role.replace(/_/g, " ")} is pending review. An administrator
            needs to approve it before you can access the dashboard.
          </p>
          <form action={signOut}>
            <Button type="submit" variant="outline" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar
          schoolName={profile.schools?.name ?? ""}
          fullName={profile.full_name}
          role={profile.role}
        />
        <main className="flex-1 bg-muted/20 p-6">{children}</main>
      </div>
    </div>
  );
}
