"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchStudentsAction, type SearchResult } from "@/features/students/actions";

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Clearing on short queries happens in the change handler; the effect only
  // owns the debounced fetch, so it never sets state synchronously.
  useEffect(() => {
    if (query.trim().length < 2) return;

    const timeout = setTimeout(() => {
      startTransition(async () => {
        const data = await searchStudentsAction(query);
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
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) {
            router.push(`/students/${results[0].id}`);
            setOpen(false);
          }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search students by name or ID..."
        className="pl-8"
      />
      {isPending && (
        <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 w-full overflow-hidden rounded-lg border bg-popover shadow-lg">
          {results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/students/${r.id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted"
                  >
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">
                      {r.firstName} {r.lastName}
                    </span>
                    <span className="text-muted-foreground">{r.studentCode}</span>
                    {r.className && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {r.className}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            !isPending && (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                No students found for &quot;{query}&quot;
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
