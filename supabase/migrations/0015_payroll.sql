-- Gaffer: Payroll module.
-- One record per staff member per period ("2026-07"); net pay is derived
-- (base + allowances - deductions), not stored.

create table public.payroll_records (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  period text not null,
  base_salary numeric(12, 2) not null,
  allowances numeric(12, 2) not null default 0,
  deductions numeric(12, 2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, period)
);

create index payroll_records_school_id_idx on public.payroll_records (school_id);
create index payroll_records_period_idx on public.payroll_records (school_id, period);

create trigger payroll_records_set_updated_at
  before update on public.payroll_records
  for each row execute function public.set_updated_at();

alter table public.payroll_records enable row level security;

-- Salary data is sensitive: select is gated to finance roles too, not
-- tenant-wide like the academic modules.
create policy payroll_records_select on public.payroll_records
  for select using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  );

create policy payroll_records_manage on public.payroll_records
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  );
