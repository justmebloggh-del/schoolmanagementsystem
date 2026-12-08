"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Menu, Moon, Sun, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LINKS = [
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "Help", href: "/help" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function Nav() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link href="/" aria-label="Gaffer home" className="flex items-center">
          <Logo height={48} priority />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link.href) ? "page" : undefined}
              className={`text-sm font-medium hover:text-foreground ${isCurrent(link.href) ? "text-foreground underline decoration-gold-500 decoration-2 underline-offset-8" : "text-muted-foreground"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="hidden sm:inline-flex">
                  <Globe className="h-4.5 w-4.5" />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Language</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>English (more coming soon)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-4.5 w-4.5 scale-100 dark:scale-0" />
            <Moon className="absolute h-4.5 w-4.5 scale-0 dark:scale-100" />
          </Button>

          <Button
            variant="ghost"
            className="hidden sm:inline-flex"
            nativeButton={false}
            render={<Link href="/sign-in">Sign in</Link>}
          />
          <Button
            variant="outline"
            className="hidden sm:inline-flex"
            nativeButton={false}
            render={<Link href="/contact">Book Demo</Link>}
          />
          <Button nativeButton={false} render={<Link href="/sign-up">Start Free Trial</Link>} />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72">
          <SheetTitle className="px-4 pt-4"><Logo height={32} /></SheetTitle>
          <nav className="flex flex-col gap-1 p-4">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isCurrent(link.href) ? "page" : undefined}
                className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-muted aria-[current=page]:bg-green-100 aria-[current=page]:text-green-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-4 flex flex-col gap-2 border-t pt-4">
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/sign-in">Sign in</Link>}
              />
              <Button nativeButton={false} render={<Link href="/sign-up">Start Free Trial</Link>} />
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
