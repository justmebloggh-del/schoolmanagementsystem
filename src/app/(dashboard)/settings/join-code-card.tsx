"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function JoinCodeCard({ joinCode }: { joinCode: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/30 p-4">
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          School join code
        </div>
        <div className="mt-1 font-mono text-2xl font-semibold tracking-widest">{joinCode}</div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          navigator.clipboard.writeText(joinCode);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
