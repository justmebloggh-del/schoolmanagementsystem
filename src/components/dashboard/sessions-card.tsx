"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Laptop } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";
import { revokeMySessionAction, type MySession } from "@/features/security/sessions";

// Lightweight, display-only parse — good enough to show "Chrome on macOS"
// without pulling in a UA-parsing dependency for this one card.
function describeDevice(userAgent: string | null): string {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Mac OS X/.test(userAgent)
    ? "macOS"
    : /Windows/.test(userAgent)
      ? "Windows"
      : /Android/.test(userAgent)
        ? "Android"
        : /iPhone|iPad/.test(userAgent)
          ? "iOS"
          : "Unknown OS";
  return `${browser} on ${os}`;
}

export function SessionsCard({ sessions }: { sessions: MySession[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function revoke(sessionId: string) {
    startTransition(async () => {
      const result = await revokeMySessionAction(sessionId);
      if (result?.error) toast.error(result.error);
      else {
        toast.success("Session revoked");
        router.refresh();
      }
    });
  }

  function logOutEverywhere() {
    startTransition(async () => {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: "global" });
      router.push("/sign-in");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Laptop className="h-4 w-4" /> Active sessions
        </CardTitle>
        <CardDescription>Devices currently signed in to your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sessions.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Signed in</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{describeDevice(s.userAgent)}</TableCell>
                  <TableCell className="text-muted-foreground">{s.ip ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(s.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() => revoke(s.id)}
                    >
                      Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground">No active sessions found.</p>
        )}
        <Button variant="outline" disabled={isPending} onClick={logOutEverywhere}>
          Log out everywhere
        </Button>
      </CardContent>
    </Card>
  );
}
