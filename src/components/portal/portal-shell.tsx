import { signOut } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { PortalNav, type PortalNavItem } from "./portal-nav";

// Chrome shared by the Student and Teacher portals: brand bar, horizontal
// nav, sign-out. Deliberately lighter than the admin sidebar shell.
export function PortalShell({
  portalLabel,
  schoolName,
  userName,
  navItems,
  logoUrl,
  primaryColor,
  children,
}: {
  portalLabel: string;
  schoolName: string;
  userName: string;
  navItems: PortalNavItem[];
  logoUrl?: string | null;
  primaryColor?: string | null;
  children: React.ReactNode;
}) {
  // Admin-set school accent color; students/staff can't change it.
  // The old default blue counts as "no choice made", so the Gaffer green shows.
  const brandStyle = primaryColor && primaryColor.toUpperCase() !== "#0F4C81"
    ? ({ "--primary": primaryColor } as React.CSSProperties)
    : undefined;

  return (
    <div className="flex min-h-screen flex-col" style={brandStyle}>
      <header className="border-b bg-background">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4">
          <div className="flex items-center gap-2.5">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`${schoolName} logo`}
                className="h-9 w-9 shrink-0 rounded object-contain"
              />
            ) : null}
            <div>
              <div className="text-base font-bold text-primary">Gaffer</div>
              <p className="text-xs text-muted-foreground">
                {schoolName} · {portalLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{userName}</span>
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pt-2">
          <PortalNav items={navItems} />
        </div>
      </header>
      <main className="flex-1 bg-muted/20 p-4 sm:p-6">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
