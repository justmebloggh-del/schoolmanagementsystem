"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { planCodes } from "@/features/billing/validations";

const STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "trialing", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Payment due" },
  { value: "canceled", label: "Canceled" },
  { value: "paused", label: "Paused" },
];

export function SchoolFilters({ plan, status }: { plan?: string; status?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page");
    router.push(`/super-admin/schools?${params.toString()}`);
  }

  return (
    <div className="flex gap-2">
      <Select value={plan ?? "all"} onValueChange={(v) => setParam("plan", v)}>
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All plans</SelectItem>
          {planCodes.map((code) => (
            <SelectItem key={code} value={code} className="capitalize">
              {code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={status ?? "all"} onValueChange={(v) => setParam("status", v)}>
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
