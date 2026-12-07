-- Gaffer: Term attendance totals.
-- Additive to the existing daily register (attendance_records, 0011): an
-- end-of-term summary of total school days plus each student's days
-- present, feeding the attendance line on GES report cards. Absent count
-- and percentage are derived at read time, not stored.

create table public.term_attendance_totals (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  total_days int not null check (total_days > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- One school-wide default row (class_id null) plus optional per-class
-- overrides; both unique per term.
create unique index term_attendance_totals_class_uidx
  on public.term_attendance_totals (term_id, class_id) where class_id is not null;
create unique index term_attendance_totals_school_uidx
  on public.term_attendance_totals (term_id) where class_id is null;

create trigger term_attendance_totals_set_updated_at
  before update on public.term_attendance_totals
  for each row execute function public.set_updated_at();

create table public.student_term_attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  days_present int not null default 0 check (days_present >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (term_id, student_id)
);

create index student_term_attendance_class_term_idx on public.student_term_attendance (class_id, term_id);

create trigger student_term_attendance_set_updated_at
  before update on public.student_term_attendance
  for each row execute function public.set_updated_at();

alter table public.term_attendance_totals enable row level security;
alter table public.student_term_attendance enable row level security;

create policy term_attendance_totals_select on public.term_attendance_totals
  for select using (school_id = public.current_school_id());

create policy term_attendance_totals_manage on public.term_attendance_totals
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());

create policy student_term_attendance_select on public.student_term_attendance
  for select using (school_id = public.current_school_id());

create policy student_term_attendance_manage on public.student_term_attendance
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());
