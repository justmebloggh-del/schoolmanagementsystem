import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import type {
  BillingCurrency,
  BillingCycle,
  BillingPaymentMethod,
  CouponType,
  PaymentProviderCode,
  PlanCode,
} from "@/types/database";
import { PlanForm } from "./plan-form";
import { CreateCouponForm, ToggleCouponButton } from "./coupon-form";
import { CreateTaxRateForm, ToggleTaxRateButton } from "./tax-rate-form";
import { ProviderToggle } from "./provider-toggle";

const PROVIDER_LABEL: Record<PaymentProviderCode, string> = {
  manual: "Bank Transfer / Manual",
  paystack: "Paystack",
  flutterwave: "Flutterwave",
  hubtel: "Hubtel",
};

export default async function BillingConfigPage() {
  const supabase = await createClient();

  const [
    { data: plans },
    { data: prices },
    { data: coupons },
    { data: taxRates },
    { data: providers },
  ] = await Promise.all([
    supabase
      .from("billing_plans")
      .select("id, code, name, description, student_limit, is_active, sort_order")
      .order("sort_order")
      .returns<
        {
          id: string;
          code: PlanCode;
          name: string;
          description: string | null;
          student_limit: number | null;
          is_active: boolean;
          sort_order: number;
        }[]
      >(),
    supabase
      .from("billing_plan_prices")
      .select("id, plan_id, billing_cycle, currency, amount, is_active")
      .returns<
        {
          id: string;
          plan_id: string;
          billing_cycle: BillingCycle;
          currency: BillingCurrency;
          amount: number;
          is_active: boolean;
        }[]
      >(),
    supabase
      .from("coupons")
      .select("id, code, type, value, currency, max_redemptions, redemptions_count, valid_until, is_active")
      .order("created_at", { ascending: false })
      .returns<
        {
          id: string;
          code: string;
          type: CouponType;
          value: number;
          currency: BillingCurrency | null;
          max_redemptions: number | null;
          redemptions_count: number;
          valid_until: string | null;
          is_active: boolean;
        }[]
      >(),
    supabase
      .from("tax_rates")
      .select("id, country_code, name, rate_percent, is_inclusive, is_active")
      .returns<
        {
          id: string;
          country_code: string;
          name: string;
          rate_percent: number;
          is_inclusive: boolean;
          is_active: boolean;
        }[]
      >(),
    supabase
      .from("payment_providers")
      .select("code, is_enabled, supported_currencies, supported_methods")
      .returns<
        {
          code: PaymentProviderCode;
          is_enabled: boolean;
          supported_currencies: BillingCurrency[];
          supported_methods: BillingPaymentMethod[];
        }[]
      >(),
  ]);

  const pricesByPlan = new Map<string, typeof prices>();
  for (const p of prices ?? []) {
    const list = pricesByPlan.get(p.plan_id) ?? [];
    list.push(p);
    pricesByPlan.set(p.plan_id, list);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing Configuration"
        description="Manage plans, pricing, coupons, tax rates, and payment providers — no SQL required."
      />

      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans">Plans &amp; Pricing</TabsTrigger>
          <TabsTrigger value="coupons">Coupons</TabsTrigger>
          <TabsTrigger value="taxes">Tax Rates</TabsTrigger>
          <TabsTrigger value="providers">Payment Providers</TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="space-y-4 pt-4">
          {(plans ?? []).map((plan) => (
            <Card key={plan.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 capitalize">
                  {plan.name}
                  {!plan.is_active ? <Badge variant="outline">Inactive</Badge> : null}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PlanForm
                  planId={plan.id}
                  name={plan.name}
                  description={plan.description}
                  studentLimit={plan.student_limit}
                  isActive={plan.is_active}
                  sortOrder={plan.sort_order}
                  prices={pricesByPlan.get(plan.id) ?? []}
                />
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="coupons" className="space-y-4 pt-4">
          <Card>
            <CardHeader>
              <CardTitle>New coupon</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateCouponForm />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              {coupons && coupons.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Redemptions</TableHead>
                      <TableHead>Valid until</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-28" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {coupons.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono font-medium">{c.code}</TableCell>
                        <TableCell className="capitalize">{c.type.replace("_", " ")}</TableCell>
                        <TableCell>
                          {c.value}
                          {c.type === "percent" ? "%" : c.currency ? ` ${c.currency}` : ""}
                        </TableCell>
                        <TableCell>
                          {c.redemptions_count}
                          {c.max_redemptions ? ` / ${c.max_redemptions}` : ""}
                        </TableCell>
                        <TableCell>
                          {c.valid_until ? new Date(c.valid_until).toLocaleDateString() : "No expiry"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={c.is_active ? "default" : "outline"}>
                            {c.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ToggleCouponButton couponId={c.id} isActive={c.is_active} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No coupons yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="taxes" className="space-y-4 pt-4">
          <Card>
            <CardHeader>
              <CardTitle>New tax rate</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateTaxRateForm />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              {taxRates && taxRates.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Country</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Rate</TableHead>
                      <TableHead>Inclusive</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-28" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {taxRates.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>{t.country_code}</TableCell>
                        <TableCell>{t.name}</TableCell>
                        <TableCell>{t.rate_percent}%</TableCell>
                        <TableCell>{t.is_inclusive ? "Yes" : "No"}</TableCell>
                        <TableCell>
                          <Badge variant={t.is_active ? "default" : "outline"}>
                            {t.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ToggleTaxRateButton taxRateId={t.id} isActive={t.is_active} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No tax rates yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="providers" className="space-y-4 pt-4">
          <Card>
            <CardContent className="overflow-x-auto pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider</TableHead>
                    <TableHead>Currencies</TableHead>
                    <TableHead>Methods</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-28" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(providers ?? []).map((p) => (
                    <TableRow key={p.code}>
                      <TableCell className="font-medium">{PROVIDER_LABEL[p.code]}</TableCell>
                      <TableCell>{p.supported_currencies.join(", ")}</TableCell>
                      <TableCell className="capitalize">
                        {p.supported_methods.join(", ").replace(/_/g, " ")}
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.is_enabled ? "default" : "outline"}>
                          {p.is_enabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ProviderToggle code={p.code} isEnabled={p.is_enabled} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
