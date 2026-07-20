-- Gaffer: Assignments module.
-- Homework/coursework given to a class, optionally tied to a subject.
-- Same tenancy/soft-delete shape as exams (0012); managed by academic staff.

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  description text,
  due_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index assignments_school_id_idx on public.assignments (school_id);
create index assignments_class_id_idx on public.assignments (class_id);

create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

alter table public.assignments enable row level security;

create policy assignments_select on public.assignments
  for select using (school_id = public.current_school_id());

create policy assignments_manage on public.assignments
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());
