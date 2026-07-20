-- Gaffer: Hostel module.
-- Hostels (dorm blocks) and student allocations. Occupancy is derived:
-- allocations with released_on null.

create table public.hostels (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  capacity integer,
  warden_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index hostels_school_id_idx on public.hostels (school_id);

create trigger hostels_set_updated_at
  before update on public.hostels
  for each row execute function public.set_updated_at();

alter table public.hostels enable row level security;

create policy hostels_select on public.hostels
  for select using (school_id = public.current_school_id());

create policy hostels_manage on public.hostels
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create table public.hostel_allocations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  hostel_id uuid not null references public.hostels (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  room text,
  allocated_on date not null default current_date,
  released_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index hostel_allocations_school_id_idx on public.hostel_allocations (school_id);
create index hostel_allocations_hostel_id_idx on public.hostel_allocations (hostel_id);

create trigger hostel_allocations_set_updated_at
  before update on public.hostel_allocations
  for each row execute function public.set_updated_at();

alter table public.hostel_allocations enable row level security;

create policy hostel_allocations_select on public.hostel_allocations
  for select using (school_id = public.current_school_id());

create policy hostel_allocations_manage on public.hostel_allocations
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
