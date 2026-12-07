-- Gaffer: Weekly timetable per class.
-- One slot per class+day+period holds a subject; the teacher is never
-- stored here — it's derived at render time from subjects.teacher_id, so a
-- later teacher reassignment is reflected automatically everywhere.
-- Building the schedule is an admin/structural task (same tier as
-- Calendar, 0022_calendar.sql), not day-to-day academic entry.

create table public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 1 and 5),
  period_number smallint not null check (period_number > 0),
  subject_id uuid references public.subjects (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_id, day_of_week, period_number)
);

create index timetable_slots_school_id_idx on public.timetable_slots (school_id);
create index timetable_slots_class_id_idx on public.timetable_slots (class_id);

create trigger timetable_slots_set_updated_at
  before update on public.timetable_slots
  for each row execute function public.set_updated_at();

alter table public.timetable_slots enable row level security;

create policy timetable_slots_select on public.timetable_slots
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or class_id = public.current_student_class_id())
  );

create policy timetable_slots_manage on public.timetable_slots
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
