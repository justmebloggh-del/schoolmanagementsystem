import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatTile } from "@/components/brand/stat-tile";
import { EmptyState } from "@/components/brand/empty-state";
import { formatGHS, toPesewas } from "@/lib/money";

export default async function ParentHome() {
  const supabase = await createClient();
  // Row level security returns only this parent's own children.
  const { data: children } = await supabase
    .from("students")
    .select("id, first_name, last_name, student_code, classes(name)")
    .eq("status", "active")
    .order("first_name")
    .returns<{ id: string; first_name: string; last_name: string; student_code: string; classes: { name: string } | null }[]>();

  const balances = await Promise.all(
    (children ?? []).map(async (c) => {
      const { data } = await supabase.rpc("student_fee_summary", { p_student: c.id });
      return Number(data?.[0]?.balance ?? 0);
    }),
  );

  if (!children || children.length === 0) {
    return (
      <EmptyState
        title="No children linked yet"
        description="Ask the school office to link your account to your child's record."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My children</h1>
        <p className="text-muted-foreground">Fees, attendance and results for each child.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {children.map((c, i) => (
          <li key={c.id}>
            <Link href={`/parent/children/${c.id}`} className="block rounded-xl border bg-card p-4 transition hover:border-primary">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {c.first_name} {c.last_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {c.classes?.name ?? "No class yet"} · {c.student_code}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <StatTile className="mt-3 border-0 bg-muted/50" label="Fees outstanding" value={formatGHS(toPesewas(balances[i]))} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
