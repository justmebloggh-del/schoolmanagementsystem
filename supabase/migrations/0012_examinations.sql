-- Gaffer: Examinations module.
-- An exam is scoped to one class (Midterm, Final, Quiz, ...); results are
-- entered per student per subject against that exam. Reuses is_academic_staff()
-- from 0011_attendance.sql — same "admin tiers or teaching staff" rule applies
-- to entering grades as to marking attendance.

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  name text not null,
  exam_type text not null default 'other' check (exam_type in ('quiz', 'test', 'midterm', 'final', 'other')),
  term text,
  exam_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index exams_school_id_idx on public.exams (school_id);
create index exams_class_id_idx on public.exams (class_id);

create trigger exams_set_updated_at
  before update on public.exams
  for each row execute function public.set_updated_at();

alter table public.exams enable row level security;

create policy exams_select on public.exams
  for select using (school_id = public.current_school_id());

create policy exams_manage on public.exams
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());

create table public.exam_results (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  exam_id uuid not null references public.exams (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  score numeric(6, 2) not null,
  max_score numeric(6, 2) not null default 100,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exam_id, student_id, subject_id)
);

create index exam_results_school_id_idx on public.exam_results (school_id);
create index exam_results_exam_id_idx on public.exam_results (exam_id);
create index exam_results_student_id_idx on public.exam_results (student_id);

create trigger exam_results_set_updated_at
  before update on public.exam_results
  for each row execute function public.set_updated_at();

alter table public.exam_results enable row level security;

create policy exam_results_select on public.exam_results
  for select using (school_id = public.current_school_id());

create policy exam_results_manage on public.exam_results
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());
