import Link from "next/link";
import { cn } from "@/lib/utils";

export interface LinkTabItem {
  value: string;
  label: string;
  href: string;
}

export function LinkTabs({ tabs, active }: { tabs: LinkTabItem[]; active: string }) {
  return (
    <div className="inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-[3px]">
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={tab.href}
          className={cn(
            "rounded-md px-3 py-1 text-sm font-medium transition-all",
            tab.value === active
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
