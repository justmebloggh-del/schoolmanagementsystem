-- Gaffer: Subjects module.
-- A subject catalog per school (Math, English, etc.), each optionally
-- assigned a default teacher. Mirrors the `classes` table shape/policies
-- from 0002_students.sql — same tenancy and management-role rules apply.

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  code text,
  teacher_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (school_id, name)
);

create index subjects_school_id_idx on public.subjects (school_id);

create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

alter table public.subjects enable row level security;

create policy subjects_select on public.subjects
  for select using (school_id = public.current_school_id());

create policy subjects_manage on public.subjects
  for all using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());
