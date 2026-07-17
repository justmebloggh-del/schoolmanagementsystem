-- Gaffer: join-existing-school flow + Student Management module.

-- ---------------------------------------------------------------------------
-- Join codes: every school gets a short shareable code so staff/parents can
-- request to join it at signup, instead of only self-provisioning a new one.
-- ---------------------------------------------------------------------------
create or replace function public.generate_join_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no ambiguous 0/O/1/I
  result text;
  i int;
begin
  loop
    result := '';
    for i in 1..6 loop
      result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.schools where join_code = result);
  end loop;
  return result;
end;
$$;

alter table public.schools add column join_code text unique;
update public.schools set join_code = public.generate_join_code() where join_code is null;
alter table public.schools alter column join_code set not null;

-- ---------------------------------------------------------------------------
-- Tighten current_school_id(): only an *approved* (is_active) profile's
-- school_id counts for tenant-scoped RLS. A pending joiner otherwise gets
-- full read access to every table gated by current_school_id() the instant
-- they submit a join request, before any admin approves them.
-- own_school_id() is the unconditional version, used only for the narrow
-- case of letting a pending user see their own school's public info.
-- ---------------------------------------------------------------------------
create or replace function public.current_school_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.own_school_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid();
$$;

drop policy if exists schools_select on public.schools;
create policy schools_select on public.schools
  for select using (
    public.is_super_admin() or id = public.own_school_id()
  );

-- ---------------------------------------------------------------------------
-- Roles allowed to self-request via join code (excludes owner/admin tiers,
-- which must be granted by an existing admin, not claimed at signup).
-- Roles allowed to manage student records.
-- ---------------------------------------------------------------------------
create or replace function public.is_self_join_role(r text)
returns boolean
language sql
immutable
as $$
  select r in (
    'teacher', 'class_teacher', 'accountant', 'parent', 'student',
    'receptionist', 'librarian', 'transport_officer', 'nurse', 'store_keeper', 'security'
  );
$$;

create or replace function public.is_student_data_manager()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select role in ('school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'receptionist')
     from public.profiles where id = auth.uid() and is_active = true),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- handle_new_user: add the join_school branch alongside school_owner.
-- Join requests are always created with is_active = false regardless of
-- what the client sends — an admin must approve them via /settings.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_school_id uuid;
  meta jsonb := new.raw_user_meta_data;
  base_slug text;
  candidate_slug text;
  suffix int := 0;
  target_school_id uuid;
  requested_role text;
begin
  if meta ->> 'signup_role' = 'school_owner' then
    base_slug := lower(regexp_replace(coalesce(meta ->> 'school_name', 'school'), '[^a-zA-Z0-9]+', '-', 'g'));
    candidate_slug := base_slug;
    while exists (select 1 from public.schools where slug = candidate_slug) loop
      suffix := suffix + 1;
      candidate_slug := base_slug || '-' || suffix::text;
    end loop;

    insert into public.schools (name, slug, join_code)
    values (
      coalesce(meta ->> 'school_name', 'Untitled School'),
      candidate_slug,
      public.generate_join_code()
    )
    returning id into new_school_id;

    insert into public.profiles (id, school_id, role, full_name, is_active)
    values (new.id, new_school_id, 'school_owner', coalesce(meta ->> 'full_name', new.email), true);

  elsif meta ->> 'signup_role' = 'join_school' then
    select id into target_school_id
    from public.schools
    where join_code = upper(coalesce(meta ->> 'join_code', ''));

    if target_school_id is null then
      raise exception 'Invalid school join code';
    end if;

    requested_role := meta ->> 'requested_role';
    if requested_role is null or not public.is_self_join_role(requested_role) then
      raise exception 'Invalid role selection';
    end if;

    insert into public.profiles (id, school_id, role, full_name, is_active)
    values (new.id, target_school_id, requested_role, coalesce(meta ->> 'full_name', new.email), false);
  end if;

  return new;
end;
$$;

-- Admins approving a pending member need to update role/is_active on rows
-- that are not their own — extend the existing admin-manage policy's role
-- set to match is_student_data_manager-equivalent admin tiers (unchanged
-- logic, kept here as-is from 0001; no redefinition needed).

-- ---------------------------------------------------------------------------
-- classes
-- ---------------------------------------------------------------------------
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  name text not null,
  level text,
  stream text,
  class_teacher_id uuid references public.profiles (id) on delete set null,
  capacity int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (school_id, name)
);

create index classes_school_id_idx on public.classes (school_id);

create trigger classes_set_updated_at
  before update on public.classes
  for each row execute function public.set_updated_at();

alter table public.classes enable row level security;

create policy classes_select on public.classes
  for select using (school_id = public.current_school_id());

create policy classes_manage on public.classes
  for all using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());

-- ---------------------------------------------------------------------------
-- guardians
-- ---------------------------------------------------------------------------
create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  full_name text not null,
  relationship text,
  phone text,
  email text,
  occupation text,
  address text,
  ghana_card_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index guardians_school_id_idx on public.guardians (school_id);

create trigger guardians_set_updated_at
  before update on public.guardians
  for each row execute function public.set_updated_at();

alter table public.guardians enable row level security;

create policy guardians_select on public.guardians
  for select using (school_id = public.current_school_id());

create policy guardians_manage on public.guardians
  for all using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());

-- ---------------------------------------------------------------------------
-- students
-- ---------------------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_code text not null,
  first_name text not null,
  last_name text not null,
  gender text check (gender in ('male', 'female')),
  date_of_birth date,
  class_id uuid references public.classes (id) on delete set null,
  status text not null default 'active'
    check (status in ('active', 'graduated', 'suspended', 'withdrawn', 'transferred')),
  admission_date date not null default current_date,
  address text,
  photo_url text,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (school_id, student_code)
);

create index students_school_id_idx on public.students (school_id);
create index students_class_id_idx on public.students (class_id);
create index students_name_idx on public.students (school_id, last_name, first_name);

create trigger students_set_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

alter table public.students enable row level security;

-- v1: tenant-level visibility only (any active school member can read
-- student rows). Narrowing by role — teachers to their own class, parents/
-- students to their own linked records — is a follow-up, not yet applied.
create policy students_select on public.students
  for select using (school_id = public.current_school_id());

create policy students_manage on public.students
  for all using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());

-- ---------------------------------------------------------------------------
-- student_guardians (many-to-many)
-- ---------------------------------------------------------------------------
create table public.student_guardians (
  student_id uuid not null references public.students (id) on delete cascade,
  guardian_id uuid not null references public.guardians (id) on delete cascade,
  is_primary boolean not null default false,
  primary key (student_id, guardian_id)
);

alter table public.student_guardians enable row level security;

create policy student_guardians_select on public.student_guardians
  for select using (
    exists (
      select 1 from public.students s
      where s.id = student_guardians.student_id
        and s.school_id = public.current_school_id()
    )
  );

create policy student_guardians_manage on public.student_guardians
  for all using (
    public.is_student_data_manager()
    and exists (
      select 1 from public.students s
      where s.id = student_guardians.student_id
        and s.school_id = public.current_school_id()
    )
  )
  with check (
    public.is_student_data_manager()
    and exists (
      select 1 from public.students s
      where s.id = student_guardians.student_id
        and s.school_id = public.current_school_id()
    )
  );
