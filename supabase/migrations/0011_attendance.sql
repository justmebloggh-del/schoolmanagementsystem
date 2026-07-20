-- Gaffer: Attendance module.
-- Daily per-student attendance, marked per class. Reuses the tenancy/soft-
-- delete shape from classes/subjects (0002/0010).
--
-- is_academic_staff(): teachers need to mark attendance for their own
-- classes, but is_student_data_manager() (0002) deliberately excludes
-- teacher/class_teacher — it's scoped to admin-tier student *record*
-- editing (profile fields, enrollment), not day-to-day academic entry.
-- Attendance, Examinations, and Assignments all need "admin tiers OR
-- teaching staff", so this is factored out for reuse across those
-- migrations rather than repeating the role list inline each time.
create or replace function public.is_academic_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select role in (
       'school_owner', 'headmaster', 'assistant_headmaster', 'administrator',
       'teacher', 'class_teacher'
     )
     from public.profiles where id = auth.uid() and is_active = true),
    false
  );
$$;

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  date date not null,
  status text not null default 'present' check (status in ('present', 'absent', 'late', 'excused')),
  notes text,
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, date)
);

create index attendance_records_school_id_idx on public.attendance_records (school_id);
create index attendance_records_class_date_idx on public.attendance_records (class_id, date);

create trigger attendance_records_set_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

alter table public.attendance_records enable row level security;

-- v1: tenant-level visibility only, same caveat as students_select (0002) —
-- narrowing a teacher's view to just their assigned classes is a follow-up.
create policy attendance_records_select on public.attendance_records
  for select using (school_id = public.current_school_id());

create policy attendance_records_manage on public.attendance_records
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());
