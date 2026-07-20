-- Gaffer: Transport module.
-- Routes and the vehicles assigned to them. Driver is free text, not a
-- profile — drivers rarely have accounts.

create table public.transport_routes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  description text,
  fare numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index transport_routes_school_id_idx on public.transport_routes (school_id);

create trigger transport_routes_set_updated_at
  before update on public.transport_routes
  for each row execute function public.set_updated_at();

alter table public.transport_routes enable row level security;

create policy transport_routes_select on public.transport_routes
  for select using (school_id = public.current_school_id());

create policy transport_routes_manage on public.transport_routes
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'transport_officer'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'transport_officer'])
  );

create table public.transport_vehicles (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  route_id uuid references public.transport_routes (id) on delete set null,
  plate_number text not null,
  capacity integer,
  driver_name text,
  driver_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index transport_vehicles_school_id_idx on public.transport_vehicles (school_id);

create trigger transport_vehicles_set_updated_at
  before update on public.transport_vehicles
  for each row execute function public.set_updated_at();

alter table public.transport_vehicles enable row level security;

create policy transport_vehicles_select on public.transport_vehicles
  for select using (school_id = public.current_school_id());

create policy transport_vehicles_manage on public.transport_vehicles
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'transport_officer'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'transport_officer'])
  );
