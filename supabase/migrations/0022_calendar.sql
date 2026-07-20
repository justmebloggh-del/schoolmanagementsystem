-- Gaffer: Calendar module.
-- School events; single-day events leave ends_on null.

create table public.school_events (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'other' check (category in ('academic', 'exam', 'holiday', 'meeting', 'sports', 'other')),
  starts_on date not null,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index school_events_school_id_idx on public.school_events (school_id);
create index school_events_starts_on_idx on public.school_events (school_id, starts_on);

create trigger school_events_set_updated_at
  before update on public.school_events
  for each row execute function public.set_updated_at();

alter table public.school_events enable row level security;

create policy school_events_select on public.school_events
  for select using (school_id = public.current_school_id());

create policy school_events_manage on public.school_events
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
