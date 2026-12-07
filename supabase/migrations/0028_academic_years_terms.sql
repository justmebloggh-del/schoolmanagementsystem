-- Gaffer: Academic years & terms.
-- Introduces a managed "current term" concept, replacing the free-text
-- `term` strings scattered on exams/fee_structures. Everything GES-report-
-- card related (scores, attendance totals, remarks) hangs off `terms`.

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (school_id, name)
);

create table public.terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  name text not null,
  term_number int not null check (term_number in (1, 2, 3)),
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (academic_year_id, term_number)
);

create index academic_years_school_id_idx on public.academic_years (school_id);
create index terms_school_id_idx on public.terms (school_id);
create index terms_academic_year_id_idx on public.terms (academic_year_id);

create trigger academic_years_set_updated_at
  before update on public.academic_years
  for each row execute function public.set_updated_at();

create trigger terms_set_updated_at
  before update on public.terms
  for each row execute function public.set_updated_at();

-- Only one term per school may be current at a time.
create or replace function public.enforce_single_current_term()
returns trigger
language plpgsql
as $$
begin
  if new.is_current then
    update public.terms
    set is_current = false
    where school_id = new.school_id and id <> new.id and is_current = true;
  end if;
  return new;
end;
$$;

create trigger terms_enforce_single_current
  before insert or update of is_current on public.terms
  for each row
  when (new.is_current = true)
  execute function public.enforce_single_current_term();

-- Defense-in-depth alongside the trigger above.
create unique index terms_one_current_per_school_idx on public.terms (school_id) where is_current;

alter table public.academic_years enable row level security;
alter table public.terms enable row level security;

create policy academic_years_select on public.academic_years
  for select using (school_id = public.current_school_id());

create policy academic_years_manage on public.academic_years
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create policy terms_select on public.terms
  for select using (school_id = public.current_school_id());

create policy terms_manage on public.terms
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
