"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, findActiveHref, type NavItem } from "./nav-config";

/** Sidebar navigation: grouped, with collapsible sub-menus. Dark green surface. */
export function NavList({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [query, setQuery] = useState("");
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const activeHref = findActiveHref(pathname, search);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.children?.some((c) => c.label.toLowerCase().includes(q)),
      ),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  function isOpen(item: NavItem) {
    const containsActive = item.children?.some((c) => c.href === activeHref) ?? false;
    return toggled[item.label] ?? (containsActive || query.trim().length > 0);
  }

  const linkBase =
    "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:outline-gold-500";

  return (
    <div data-surface="dark" className="flex h-full flex-col gap-3 bg-sidebar text-sidebar-foreground">
      {!collapsed && (
        <div className="relative px-3 pt-3">
          <Search className="absolute left-6 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-green-100/70" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search menu"
            className="h-10 w-full rounded-lg border border-green-800 bg-green-800/50 pl-8 pr-2 text-sm text-white placeholder:text-green-100/70"
          />
        </div>
      )}
      <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto px-2 pb-4">
        {groups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-gold-400">
                {group.label}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const hasKids = !!item.children?.length;
                const open = hasKids && !collapsed && isOpen(item);
                const selfActive = !hasKids && item.href === activeHref;
                const childActive = hasKids && item.children!.some((c) => c.href === activeHref);

                if (!hasKids || collapsed) {
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        aria-current={selfActive ? "page" : undefined}
                        className={cn(
                          linkBase,
                          collapsed && "justify-center",
                          selfActive || childActive
                            ? "bg-green-800 text-white"
                            : "text-green-100 hover:bg-green-800/60 hover:text-white",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setToggled((t) => ({ ...t, [item.label]: !open }))}
                      className={cn(
                        linkBase,
                        "w-full text-left",
                        childActive ? "text-white" : "text-green-100 hover:bg-green-800/60 hover:text-white",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      <ChevronDown
                        className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")}
                        aria-hidden="true"
                      />
                    </button>
                    {open && (
                      <ul className="ml-4 mt-0.5 space-y-0.5 border-l border-green-800 pl-2">
                        {item.children!.map((c) => {
                          const active = c.href === activeHref;
                          return (
                            <li key={c.href}>
                              <Link
                                href={c.href}
                                onClick={onNavigate}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                  "flex min-h-10 items-center rounded-lg px-2.5 text-sm transition-colors",
                                  active
                                    ? "bg-green-800 font-medium text-gold-400"
                                    : "text-green-100 hover:bg-green-800/60 hover:text-white",
                                )}
                              >
                                {c.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 && <p className="px-2 text-sm text-green-100">Nothing matches your search.</p>}
      </nav>
    </div>
  );
}
