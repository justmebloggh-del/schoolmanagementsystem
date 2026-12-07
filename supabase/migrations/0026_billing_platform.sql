-- Gaffer: SaaS billing & subscription platform.
--
-- Design notes:
-- * schools.subscription_plan/status/trial_ends_at (0001) stay as a
--   denormalized read cache — proxy.ts and portal layouts check access on
--   every request and can't afford a join-heavy query there. A trigger
--   keeps this cache in sync whenever `subscriptions` (the source of
--   truth) changes. `grace_period_ends_at` is added to the same cache so
--   the fast path never needs to touch `subscriptions` at all.
-- * Plans/prices are decoupled tables so pricing can change without a
--   schema migration (this was an explicit requirement).
-- * invoices/payments/coupons/referral_rewards/billing_events have NO
--   client-writable RLS policy at all — every mutation goes through a
--   server action that authenticates the caller in code (requireAdmin())
--   and writes with the service-role client, the same pattern used by
--   features/provisioning. This is deliberate: if a plain RLS "admin can
--   update their own subscription" policy existed, an admin could set
--   status='active' on themselves without ever paying. Money-moving
--   tables are select-only from the client; everything else goes through
--   code that has already verified who's asking and what happened.

-- ---------------------------------------------------------------------------
-- schools: cache columns + referral identity
-- ---------------------------------------------------------------------------

alter table public.schools
  add column grace_period_ends_at timestamptz,
  add column referral_code text unique,
  add column referred_by_school_id uuid references public.schools (id) on delete set null,
  add column account_credit_balance numeric(12, 2) not null default 0;

alter table public.schools drop constraint schools_subscription_status_check;
alter table public.schools add constraint schools_subscription_status_check
  check (subscription_status in ('trialing', 'active', 'past_due', 'canceled', 'paused'));

create or replace function public.schools_set_referral_code()
returns trigger
language plpgsql
as $$
begin
  if new.referral_code is null then
    new.referral_code := upper(substr(md5(gen_random_uuid()::text), 1, 8));
  end if;
  return new;
end;
$$;

create trigger schools_set_referral_code_trigger
  before insert on public.schools
  for each row execute function public.schools_set_referral_code();

-- Backfill referral codes for schools that already existed.
update public.schools set referral_code = upper(substr(md5(id::text || clock_timestamp()::text), 1, 8))
where referral_code is null;

alter table public.schools alter column referral_code set not null;

-- ---------------------------------------------------------------------------
-- Plan catalog (platform-wide, not school-scoped)
-- ---------------------------------------------------------------------------

create table public.billing_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('starter', 'professional', 'enterprise')),
  name text not null,
  description text,
  student_limit integer, -- null = unlimited
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger billing_plans_set_updated_at
  before update on public.billing_plans
  for each row execute function public.set_updated_at();

alter table public.billing_plans enable row level security;

create policy billing_plans_select on public.billing_plans
  for select to authenticated using (true);

create policy billing_plans_manage on public.billing_plans
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create table public.billing_plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.billing_plans (id) on delete cascade,
  billing_cycle text not null check (billing_cycle in ('monthly', 'quarterly', 'biannual', 'annual')),
  currency text not null check (currency in ('GHS', 'USD', 'GBP', 'EUR')),
  amount numeric(12, 2) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (plan_id, billing_cycle, currency)
);

alter table public.billing_plan_prices enable row level security;

create policy billing_plan_prices_select on public.billing_plan_prices
  for select to authenticated using (true);

create policy billing_plan_prices_manage on public.billing_plan_prices
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Tax rates (platform-wide catalog; applied per school_billing_profiles.country_code)
-- ---------------------------------------------------------------------------

create table public.tax_rates (
  id uuid primary key default gen_random_uuid(),
  country_code text not null,
  name text not null,
  rate_percent numeric(5, 2) not null,
  is_inclusive boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (country_code, name)
);

alter table public.tax_rates enable row level security;

create policy tax_rates_select on public.tax_rates
  for select to authenticated using (true);

create policy tax_rates_manage on public.tax_rates
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Payment provider catalog. Non-secret config only — actual API keys are
-- environment variables on the server, never stored in the database.
-- ---------------------------------------------------------------------------

create table public.payment_providers (
  code text primary key check (code in ('manual', 'paystack', 'flutterwave', 'hubtel')),
  name text not null,
  is_enabled boolean not null default true,
  supported_currencies text[] not null default array['GHS'],
  supported_methods text[] not null default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payment_providers_set_updated_at
  before update on public.payment_providers
  for each row execute function public.set_updated_at();

alter table public.payment_providers enable row level security;

create policy payment_providers_select on public.payment_providers
  for select to authenticated using (true);

create policy payment_providers_manage on public.payment_providers
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Per-school billing profile (company details + tax + currency preference)
-- ---------------------------------------------------------------------------

create table public.school_billing_profiles (
  school_id uuid primary key references public.schools (id) on delete cascade,
  billing_name text,
  billing_email text,
  billing_address text,
  country_code text not null default 'GH',
  tax_id text,
  is_tax_exempt boolean not null default false,
  currency text not null default 'GHS' check (currency in ('GHS', 'USD', 'GBP', 'EUR')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger school_billing_profiles_set_updated_at
  before update on public.school_billing_profiles
  for each row execute function public.set_updated_at();

alter table public.school_billing_profiles enable row level security;

create policy school_billing_profiles_select on public.school_billing_profiles
  for select using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create policy school_billing_profiles_manage on public.school_billing_profiles
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

-- ---------------------------------------------------------------------------
-- Subscriptions: one mutable row per school (current state). Full history
-- lives in billing_events. scheduled_plan_id/scheduled_billing_cycle hold a
-- downgrade queued to take effect at the next renewal (see cron sweep).
-- ---------------------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null unique references public.schools (id) on delete cascade,
  plan_id uuid not null references public.billing_plans (id),
  billing_cycle text not null check (billing_cycle in ('monthly', 'quarterly', 'biannual', 'annual')),
  currency text not null check (currency in ('GHS', 'USD', 'GBP', 'EUR')),
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'canceled', 'paused')),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  grace_period_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  paused_at timestamptz,
  scheduled_plan_id uuid references public.billing_plans (id),
  scheduled_billing_cycle text check (scheduled_billing_cycle in ('monthly', 'quarterly', 'biannual', 'annual')),
  next_amount_due numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_status_idx on public.subscriptions (status);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

-- Select-only: mutations happen exclusively through server actions using
-- the service-role client (see features/billing/actions.ts).
create policy subscriptions_select on public.subscriptions
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create or replace function public.sync_school_subscription_cache()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  plan_code text;
begin
  select code into plan_code from public.billing_plans where id = new.plan_id;
  update public.schools
  set subscription_plan = coalesce(plan_code, subscription_plan),
      subscription_status = new.status,
      trial_ends_at = new.trial_ends_at,
      grace_period_ends_at = new.grace_period_ends_at
  where id = new.school_id;
  return new;
end;
$$;

create trigger subscriptions_sync_school_cache
  after insert or update on public.subscriptions
  for each row execute function public.sync_school_subscription_cache();

-- ---------------------------------------------------------------------------
-- Invoices, line items, payments
-- ---------------------------------------------------------------------------

create sequence public.invoice_number_seq start 1000;

create or replace function public.next_invoice_number()
returns text
language plpgsql
as $$
declare
  n bigint;
begin
  n := nextval('public.invoice_number_seq');
  return 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(n::text, 6, '0');
end;
$$;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  invoice_number text not null unique default public.next_invoice_number(),
  status text not null default 'open' check (status in ('draft', 'open', 'paid', 'void', 'uncollectible')),
  currency text not null,
  subtotal numeric(12, 2) not null default 0,
  discount_total numeric(12, 2) not null default 0,
  tax_total numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  amount_due numeric(12, 2) not null default 0,
  billing_period_start timestamptz,
  billing_period_end timestamptz,
  due_date timestamptz,
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invoices_school_id_idx on public.invoices (school_id);

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.invoices enable row level security;

create policy invoices_select on public.invoices
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create table public.invoice_line_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  description text not null,
  quantity numeric(10, 2) not null default 1,
  unit_amount numeric(12, 2) not null,
  amount numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

alter table public.invoice_line_items enable row level security;

create policy invoice_line_items_select on public.invoice_line_items
  for select using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_id
        and (
          public.is_super_admin()
          or (
            i.school_id = public.current_school_id()
            and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
          )
        )
    )
  );

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  invoice_id uuid references public.invoices (id) on delete set null,
  provider text not null references public.payment_providers (code),
  provider_reference text,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  method text check (method in ('card', 'mobile_money', 'bank_transfer', 'ussd', 'qr', 'manual')),
  amount numeric(12, 2) not null,
  currency text not null,
  payer_name text,
  payer_email text,
  payer_phone text,
  failure_reason text,
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  -- Idempotency: the same provider event/reference can only be recorded
  -- once, so a re-delivered webhook can never double-charge or double-mark
  -- an invoice paid.
  unique (provider, provider_reference)
);

create index payments_school_id_idx on public.payments (school_id);
create index payments_invoice_id_idx on public.payments (invoice_id);

alter table public.payments enable row level security;

create policy payments_select on public.payments
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create table public.dunning_attempts (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  attempt_number integer not null,
  attempted_at timestamptz not null default now(),
  result text not null check (result in ('retrying', 'succeeded', 'failed', 'exhausted')),
  next_retry_at timestamptz
);

alter table public.dunning_attempts enable row level security;

create policy dunning_attempts_select on public.dunning_attempts
  for select using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_id
        and (
          public.is_super_admin()
          or (
            i.school_id = public.current_school_id()
            and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
          )
        )
    )
  );

-- ---------------------------------------------------------------------------
-- Coupons. No general select policy — codes are validated through
-- validate_coupon() so the table can't be enumerated by listing it.
-- ---------------------------------------------------------------------------

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('percent', 'fixed', 'free_months')),
  value numeric(12, 2) not null,
  currency text check (currency in ('GHS', 'USD', 'GBP', 'EUR')),
  applies_to_plan_id uuid references public.billing_plans (id) on delete set null,
  max_redemptions integer,
  redemptions_count integer not null default 0,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.coupons enable row level security;

create policy coupons_manage on public.coupons
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  school_id uuid not null references public.schools (id) on delete cascade,
  invoice_id uuid references public.invoices (id) on delete set null,
  amount_discounted numeric(12, 2) not null,
  redeemed_at timestamptz not null default now(),
  unique (coupon_id, school_id)
);

alter table public.coupon_redemptions enable row level security;

create policy coupon_redemptions_select on public.coupon_redemptions
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create or replace function public.validate_coupon(p_code text, p_plan_id uuid)
returns table (id uuid, code text, type text, value numeric, currency text)
language sql
security definer
stable
set search_path = public
as $$
  select c.id, c.code, c.type, c.value, c.currency
  from public.coupons c
  where c.code = p_code
    and c.is_active
    and now() >= c.valid_from
    and (c.valid_until is null or now() <= c.valid_until)
    and (c.max_redemptions is null or c.redemptions_count < c.max_redemptions)
    and (c.applies_to_plan_id is null or c.applies_to_plan_id = p_plan_id)
    and not exists (
      select 1 from public.coupon_redemptions r
      where r.coupon_id = c.id and r.school_id = public.current_school_id()
    );
$$;

-- ---------------------------------------------------------------------------
-- Referral rewards (a school refers another; reward is granted to the
-- referrer as account credit once the referred school's first payment
-- succeeds — see features/billing/referrals.ts).
-- ---------------------------------------------------------------------------

create table public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer_school_id uuid not null references public.schools (id) on delete cascade,
  referred_school_id uuid not null references public.schools (id) on delete cascade,
  reward_type text not null check (reward_type in ('credit', 'free_month')),
  reward_value numeric(12, 2) not null,
  currency text not null,
  status text not null default 'pending' check (status in ('pending', 'granted')),
  granted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (referrer_school_id, referred_school_id)
);

alter table public.referral_rewards enable row level security;

create policy referral_rewards_select on public.referral_rewards
  for select using (
    public.is_super_admin()
    or referrer_school_id = public.current_school_id()
    or referred_school_id = public.current_school_id()
  );

-- ---------------------------------------------------------------------------
-- Billing audit trail + in-app notifications
-- ---------------------------------------------------------------------------

create table public.billing_events (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index billing_events_school_id_idx on public.billing_events (school_id);

alter table public.billing_events enable row level security;

create policy billing_events_select on public.billing_events
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete cascade, -- null = broadcast to school admins
  category text not null default 'billing' check (category in ('billing', 'trial', 'system')),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_school_id_idx on public.notifications (school_id);

alter table public.notifications enable row level security;

create policy notifications_select on public.notifications
  for select using (
    school_id = public.current_school_id()
    and (
      profile_id = auth.uid()
      or (
        profile_id is null
        and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
      )
    )
  );

create policy notifications_mark_read on public.notifications
  for update using (
    school_id = public.current_school_id()
    and (
      profile_id = auth.uid()
      or (
        profile_id is null
        and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Seed data: plans, prices, tax rates, payment providers
-- ---------------------------------------------------------------------------

insert into public.billing_plans (code, name, description, student_limit, features, sort_order) values
  ('starter', 'Starter', 'For small schools getting started.', 200,
   '["Core academic modules", "Email support"]'::jsonb, 1),
  ('professional', 'Professional', 'Unlimited students, every module, priority support.', null,
   '["Unlimited students", "All modules", "Parent, Teacher & Student portals", "Priority support"]'::jsonb, 2),
  ('enterprise', 'Enterprise', 'Multiple campuses, API access, white-label, SLA.', null,
   '["Unlimited everything", "Multiple campuses", "API access", "White label", "SSO", "Dedicated support", "SLA"]'::jsonb, 3)
on conflict (code) do nothing;

insert into public.billing_plan_prices (plan_id, billing_cycle, currency, amount)
select p.id, v.cycle, v.currency, v.amount
from public.billing_plans p
join (values
  ('starter', 'monthly', 'GHS', 250::numeric), ('starter', 'quarterly', 'GHS', 675::numeric),
  ('starter', 'biannual', 'GHS', 1275::numeric), ('starter', 'annual', 'GHS', 2400::numeric),
  ('starter', 'monthly', 'USD', 25::numeric), ('starter', 'quarterly', 'USD', 68::numeric),
  ('starter', 'biannual', 'USD', 128::numeric), ('starter', 'annual', 'USD', 240::numeric),
  ('professional', 'monthly', 'GHS', 600::numeric), ('professional', 'quarterly', 'GHS', 1620::numeric),
  ('professional', 'biannual', 'GHS', 3060::numeric), ('professional', 'annual', 'GHS', 5760::numeric),
  ('professional', 'monthly', 'USD', 60::numeric), ('professional', 'quarterly', 'USD', 162::numeric),
  ('professional', 'biannual', 'USD', 306::numeric), ('professional', 'annual', 'USD', 576::numeric),
  ('enterprise', 'monthly', 'GHS', 1500::numeric), ('enterprise', 'quarterly', 'GHS', 4050::numeric),
  ('enterprise', 'biannual', 'GHS', 7650::numeric), ('enterprise', 'annual', 'GHS', 14400::numeric),
  ('enterprise', 'monthly', 'USD', 150::numeric), ('enterprise', 'quarterly', 'USD', 405::numeric),
  ('enterprise', 'biannual', 'USD', 765::numeric), ('enterprise', 'annual', 'USD', 1440::numeric)
) as v(plan_code, cycle, currency, amount) on v.plan_code = p.code
on conflict (plan_id, billing_cycle, currency) do nothing;

-- Placeholder rate — confirm the applicable rate and any education-sector
-- exemption with a licensed tax advisor before charging real customers.
insert into public.tax_rates (country_code, name, rate_percent, is_inclusive) values
  ('GH', 'Ghana VAT (placeholder — confirm before go-live)', 0, false)
on conflict do nothing;

insert into public.payment_providers (code, name, is_enabled, supported_currencies, supported_methods) values
  ('manual', 'Bank Transfer / Manual', true, array['GHS', 'USD', 'GBP', 'EUR'], array['bank_transfer', 'manual']),
  ('paystack', 'Paystack', true, array['GHS', 'USD'], array['card', 'mobile_money', 'bank_transfer', 'ussd']),
  ('flutterwave', 'Flutterwave', true, array['GHS', 'USD', 'GBP', 'EUR'], array['card', 'mobile_money', 'bank_transfer', 'ussd']),
  ('hubtel', 'Hubtel', true, array['GHS'], array['mobile_money', 'card'])
on conflict (code) do nothing;

-- Backfill a subscription row for every school that already existed before
-- this migration, sourced from its current cache columns.
insert into public.subscriptions (school_id, plan_id, billing_cycle, currency, status, trial_ends_at, current_period_start, current_period_end)
select
  s.id,
  p.id,
  'monthly',
  'GHS',
  s.subscription_status,
  s.trial_ends_at,
  now(),
  null
from public.schools s
join public.billing_plans p
  on p.code = case when s.subscription_plan = 'custom' then 'enterprise' else s.subscription_plan end
where not exists (select 1 from public.subscriptions sub where sub.school_id = s.id)
on conflict (school_id) do nothing;

insert into public.school_billing_profiles (school_id, billing_name, currency)
select s.id, s.name, 'GHS' from public.schools s
where not exists (select 1 from public.school_billing_profiles b where b.school_id = s.id)
on conflict (school_id) do nothing;
