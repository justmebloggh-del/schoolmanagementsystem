-- Gaffer: Inventory module.
-- Flat item register with quantities; no stock-movement ledger in v1.

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  category text,
  quantity numeric(12, 2) not null default 0,
  unit text,
  location text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index inventory_items_school_id_idx on public.inventory_items (school_id);

create trigger inventory_items_set_updated_at
  before update on public.inventory_items
  for each row execute function public.set_updated_at();

alter table public.inventory_items enable row level security;

create policy inventory_items_select on public.inventory_items
  for select using (school_id = public.current_school_id());

create policy inventory_items_manage on public.inventory_items
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'store_keeper'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'store_keeper'])
  );
