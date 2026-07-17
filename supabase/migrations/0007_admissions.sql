-- Gaffer: Admissions module.
-- Public online applications (anon insert, no read-back) that staff review
-- and, on approval, convert atomically into a real student record — the
-- "one-click conversion" via a single security-definer RPC rather than
-- multiple client-side calls that could partially fail.

-- ---------------------------------------------------------------------------
-- Safe public projection of a school, for the public application form to
-- resolve "/apply/<slug>" without exposing join_code or subscription data.
-- ---------------------------------------------------------------------------
create or replace function public.get_public_school(p_slug text)
returns table (id uuid, name text, slug text, logo_url text, primary_color text)
language sql
security definer
stable
set search_path = public
as $$
  select s.id, s.name, s.slug, s.logo_url, s.primary_color
  from public.schools s
  where s.slug = p_slug and s.deleted_at is null;
$$;

grant execute on function public.get_public_school(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- admissions
-- ---------------------------------------------------------------------------
create table public.admissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  gender text check (gender in ('male', 'female')),
  date_of_birth date,
  -- Free text (e.g. "JHS 2"), not a classes FK: applicants don't have
  -- visibility into actual class/stream names. Staff pick the real class
  -- at approval time via approve_admission's p_class_id.
  applying_for_level text,
  address text,
  guardian_name text,
  guardian_relationship text,
  guardian_phone text,
  guardian_email text,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  resulting_student_id uuid references public.students (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index admissions_school_id_idx on public.admissions (school_id);
create index admissions_status_idx on public.admissions (school_id, status);

create trigger admissions_set_updated_at
  before update on public.admissions
  for each row execute function public.set_updated_at();

create trigger admissions_audit_log
  after insert or update or delete on public.admissions
  for each row execute function public.log_audit_event();

alter table public.admissions enable row level security;

-- Anyone (a prospective applicant, not yet a user) can submit an
-- application. They can never read applications back — only staff can,
-- scoped to their own school.
create policy admissions_insert on public.admissions
  for insert
  to anon, authenticated
  with check (true);

create policy admissions_select on public.admissions
  for select using (
    school_id = public.current_school_id() and public.is_student_data_manager()
  );

-- No generic update/delete policy: status changes only happen through the
-- approve_admission/reject_admission functions below, which run as
-- security definer and perform their own authorization check. This is
-- tighter than RLS would give a blanket "admins can update" policy, since
-- it guarantees approval always goes through the real conversion logic.

-- ---------------------------------------------------------------------------
-- approve_admission: atomically create the student (+ guardian) record and
-- mark the application approved. All-or-nothing — no partial conversions.
-- ---------------------------------------------------------------------------
create or replace function public.approve_admission(
  p_admission_id uuid,
  p_class_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  app record;
  new_student_id uuid;
  new_guardian_id uuid;
  next_num int;
  candidate_code text;
begin
  if not public.is_student_data_manager() then
    raise exception 'Not authorized to approve admissions';
  end if;

  select * into app from public.admissions where id = p_admission_id;

  if app is null or app.school_id != public.current_school_id() then
    raise exception 'Admission not found';
  end if;

  if app.status != 'pending' then
    raise exception 'This application has already been reviewed';
  end if;

  loop
    select coalesce(
      max(nullif(regexp_replace(student_code, '\D', '', 'g'), '')::int), 0
    ) + 1
    into next_num
    from public.students
    where school_id = app.school_id;

    candidate_code := 'STU-' || lpad(next_num::text, 4, '0');

    exit when not exists (
      select 1 from public.students
      where school_id = app.school_id and student_code = candidate_code
    );
  end loop;

  insert into public.students (
    school_id, student_code, first_name, last_name, gender, date_of_birth,
    class_id, address, status, admission_date
  )
  values (
    app.school_id, candidate_code, app.first_name, app.last_name, app.gender,
    app.date_of_birth, p_class_id,
    app.address, 'active', current_date
  )
  returning id into new_student_id;

  if app.guardian_name is not null then
    insert into public.guardians (school_id, full_name, relationship, phone, email)
    values (app.school_id, app.guardian_name, app.guardian_relationship, app.guardian_phone, app.guardian_email)
    returning id into new_guardian_id;

    insert into public.student_guardians (student_id, guardian_id, is_primary)
    values (new_student_id, new_guardian_id, true);
  end if;

  update public.admissions
  set status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      resulting_student_id = new_student_id
  where id = p_admission_id;

  return new_student_id;
end;
$$;

grant execute on function public.approve_admission(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- reject_admission
-- ---------------------------------------------------------------------------
create or replace function public.reject_admission(
  p_admission_id uuid,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  app record;
begin
  if not public.is_student_data_manager() then
    raise exception 'Not authorized to review admissions';
  end if;

  select * into app from public.admissions where id = p_admission_id;

  if app is null or app.school_id != public.current_school_id() then
    raise exception 'Admission not found';
  end if;

  if app.status != 'pending' then
    raise exception 'This application has already been reviewed';
  end if;

  update public.admissions
  set status = 'rejected',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = p_reason
  where id = p_admission_id;
end;
$$;

grant execute on function public.reject_admission(uuid, text) to authenticated;
