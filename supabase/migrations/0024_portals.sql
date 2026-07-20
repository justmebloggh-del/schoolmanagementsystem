-- Gaffer: Student & Staff portals.
--
-- Students get real auth accounts (admin-provisioned, never self-signup):
-- students.profile_id links the student record to its auth profile. Until
-- now every tenant-wide select policy assumed all members were staff; with
-- students signing in, those policies would leak other students' records.
-- This migration narrows the sensitive ones: staff keep tenant-wide reads,
-- students are pinned to their own rows.

alter table public.students
  add column profile_id uuid unique references public.profiles (id) on delete set null;

-- The student row belonging to the signed-in user (null for staff).
create or replace function public.current_student_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id from public.students where profile_id = auth.uid();
$$;

create or replace function public.current_student_class_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select class_id from public.students where profile_id = auth.uid();
$$;

-- Any employed role: everything in profiles.role except student/parent.
create or replace function public.is_staff_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select role not in ('student', 'parent')
     from public.profiles where id = auth.uid() and is_active = true),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Narrow tenant-wide selects: staff see all, students see self.
-- ---------------------------------------------------------------------------

drop policy students_select on public.students;
create policy students_select on public.students
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or profile_id = auth.uid())
  );

drop policy attendance_records_select on public.attendance_records;
create policy attendance_records_select on public.attendance_records
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

drop policy exam_results_select on public.exam_results;
create policy exam_results_select on public.exam_results
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

drop policy fee_payments_select on public.fee_payments;
create policy fee_payments_select on public.fee_payments
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

drop policy library_loans_select on public.library_loans;
create policy library_loans_select on public.library_loans
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

drop policy hostel_allocations_select on public.hostel_allocations;
create policy hostel_allocations_select on public.hostel_allocations
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

-- student_guardians has no school_id; tenancy rides on the student row.
drop policy student_guardians_select on public.student_guardians;
create policy student_guardians_select on public.student_guardians
  for select using (
    public.is_staff_member()
      and exists (
        select 1 from public.students s
        where s.id = student_id and s.school_id = public.current_school_id()
      )
    or student_id = public.current_student_id()
  );

-- Students see only the assignments addressed to their class.
drop policy assignments_select on public.assignments;
create policy assignments_select on public.assignments
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or class_id = public.current_student_class_id())
  );

-- Teachers post announcements too (was admin tiers only).
drop policy announcements_manage on public.announcements;
create policy announcements_manage on public.announcements
  for all using (
    school_id = public.current_school_id() and public.is_academic_staff()
  )
  with check (
    school_id = public.current_school_id() and public.is_academic_staff()
  );

-- ---------------------------------------------------------------------------
-- Assignment submissions
-- ---------------------------------------------------------------------------

create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  content text,
  file_path text,
  submitted_at timestamptz not null default now(),
  grade numeric(6, 2),
  max_grade numeric(6, 2),
  feedback text,
  graded_by uuid references public.profiles (id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create index assignment_submissions_school_id_idx on public.assignment_submissions (school_id);
create index assignment_submissions_assignment_id_idx on public.assignment_submissions (assignment_id);

create trigger assignment_submissions_set_updated_at
  before update on public.assignment_submissions
  for each row execute function public.set_updated_at();

alter table public.assignment_submissions enable row level security;

create policy assignment_submissions_select on public.assignment_submissions
  for select using (
    school_id = public.current_school_id()
    and (public.is_staff_member() or student_id = public.current_student_id())
  );

-- Students submit for themselves, and only to an assignment for their class.
create policy assignment_submissions_insert_own on public.assignment_submissions
  for insert with check (
    school_id = public.current_school_id()
    and student_id = public.current_student_id()
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.class_id = public.current_student_class_id()
    )
  );

-- Students may revise until graded.
create policy assignment_submissions_update_own on public.assignment_submissions
  for update using (
    school_id = public.current_school_id()
    and student_id = public.current_student_id()
    and graded_at is null
  );

-- Teachers grade.
create policy assignment_submissions_grade on public.assignment_submissions
  for update using (
    school_id = public.current_school_id() and public.is_academic_staff()
  );

-- ---------------------------------------------------------------------------
-- Leave requests (students and staff share one table; role derives the kind)
-- ---------------------------------------------------------------------------

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index leave_requests_school_id_idx on public.leave_requests (school_id);

create trigger leave_requests_set_updated_at
  before update on public.leave_requests
  for each row execute function public.set_updated_at();

alter table public.leave_requests enable row level security;

create policy leave_requests_select on public.leave_requests
  for select using (
    school_id = public.current_school_id()
    and (
      requester_id = auth.uid()
      or public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create policy leave_requests_insert on public.leave_requests
  for insert with check (
    school_id = public.current_school_id() and requester_id = auth.uid()
  );

create policy leave_requests_review on public.leave_requests
  for update using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

-- ---------------------------------------------------------------------------
-- Staff reports (weekly/term/incident... submitted up to admins)
-- ---------------------------------------------------------------------------

create table public.staff_reports (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  report_type text not null default 'weekly' check (
    report_type in ('weekly', 'monthly', 'term', 'department', 'academic', 'field_trip', 'incident')
  ),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index staff_reports_school_id_idx on public.staff_reports (school_id);

create trigger staff_reports_set_updated_at
  before update on public.staff_reports
  for each row execute function public.set_updated_at();

alter table public.staff_reports enable row level security;

create policy staff_reports_select on public.staff_reports
  for select using (
    school_id = public.current_school_id()
    and (
      author_id = auth.uid()
      or public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

create policy staff_reports_insert on public.staff_reports
  for insert with check (
    school_id = public.current_school_id()
    and author_id = auth.uid()
    and public.is_staff_member()
  );

-- ---------------------------------------------------------------------------
-- Storage: assignment submission files, <school_id>/<student_id>/<uuid>.<ext>
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('assignment-files', 'assignment-files', false, 20971520)
on conflict (id) do nothing;

create policy assignment_files_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and (
      public.is_staff_member()
      or (storage.foldername(name))[2] = public.current_student_id()::text
    )
  );

create policy assignment_files_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'assignment-files'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and (storage.foldername(name))[2] = public.current_student_id()::text
  );
