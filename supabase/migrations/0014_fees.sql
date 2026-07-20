-- Gaffer: Fees module.
--
-- has_any_role(): generic role gate for the domain modules that follow
-- (fees, payroll, library, transport, inventory, hostel, health). Each
-- domain pairs the admin tiers with its specialist role (accountant,
-- librarian, ...), so a parameterised check beats minting a helper per
-- module the way is_academic_staff() (0011) did for academics.
create or replace function public.has_any_role(roles text[])
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select role = any (roles)
     from public.profiles where id = auth.uid() and is_active = true),
    false
  );
$$;

-- A fee structure is a named charge (e.g. "Term 1 Tuition"), optionally
-- scoped to one class; payments are recorded against a student and
-- optionally the structure they settle.
create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null,
  term text,
  class_id uuid references public.classes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index fee_structures_school_id_idx on public.fee_structures (school_id);

create trigger fee_structures_set_updated_at
  before update on public.fee_structures
  for each row execute function public.set_updated_at();

alter table public.fee_structures enable row level security;

create policy fee_structures_select on public.fee_structures
  for select using (school_id = public.current_school_id());

create policy fee_structures_manage on public.fee_structures
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  );

create table public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  fee_structure_id uuid references public.fee_structures (id) on delete set null,
  amount numeric(12, 2) not null,
  method text not null default 'cash' check (method in ('cash', 'bank_transfer', 'mobile_money', 'cheque', 'other')),
  reference text,
  notes text,
  paid_on date not null default current_date,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index fee_payments_school_id_idx on public.fee_payments (school_id);
create index fee_payments_student_id_idx on public.fee_payments (student_id);

create trigger fee_payments_set_updated_at
  before update on public.fee_payments
  for each row execute function public.set_updated_at();

alter table public.fee_payments enable row level security;

create policy fee_payments_select on public.fee_payments
  for select using (school_id = public.current_school_id());

create policy fee_payments_manage on public.fee_payments
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
  );
