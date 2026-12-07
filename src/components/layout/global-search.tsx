"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, User, UserCog, School } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchEverythingAction, type PaletteResult } from "@/features/students/actions";

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PaletteResult[]>([]);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd+K focuses the search from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Clearing on short queries happens in the change handler; the effect only
  // owns the debounced fetch, so it never sets state synchronously.
  useEffect(() => {
    if (query.trim().length < 2) return;

    const timeout = setTimeout(() => {
      startTransition(async () => {
        const data = await searchEverythingAction(query);
        setResults(data);
        setOpen(true);
      });
    }, 250);

    return () => clearTimeout(timeout);
  }, [query]);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setOpen(false);
    }
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative mx-2 hidden max-w-md flex-1 md:block">
      <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) {
            router.push(results[0].href);
            setOpen(false);
          }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search students, staff, classes (Ctrl+K)"
        className="pl-8"
      />
      {isPending && (
        <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 w-full overflow-hidden rounded-lg border bg-popover shadow-lg">
          {results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((r) => {
                const Icon = r.kind === "student" ? User : r.kind === "staff" ? UserCog : School;
                return (
                  <li key={`${r.kind}-${r.id}`}>
                    <Link
                      href={r.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-11 items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted"
                    >
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">{r.label}</span>
                      {r.sub && <span className="ml-auto text-xs capitalize text-muted-foreground">{r.sub}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            !isPending && (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                No matches for &quot;{query}&quot;
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
