-- Gaffer: Health Centre module.
-- Visit log per student. Medical data: select is gated to admin tiers
-- plus nurse, not tenant-wide.

create table public.health_visits (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  visit_date date not null default current_date,
  complaint text not null,
  treatment text,
  notes text,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index health_visits_school_id_idx on public.health_visits (school_id);
create index health_visits_student_id_idx on public.health_visits (student_id);

create trigger health_visits_set_updated_at
  before update on public.health_visits
  for each row execute function public.set_updated_at();

alter table public.health_visits enable row level security;

create policy health_visits_select on public.health_visits
  for select using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'nurse'])
  );

create policy health_visits_manage on public.health_visits
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'nurse'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'nurse'])
  );
