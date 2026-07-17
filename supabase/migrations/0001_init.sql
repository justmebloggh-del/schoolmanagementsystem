-- Gaffer: foundation schema
-- Multi-tenant model: every tenant is a row in `schools`. Every other table
-- carries a `school_id` and is isolated via Row Level Security so one
-- school's data is never visible to another.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- schools (the tenant)
-- ---------------------------------------------------------------------------
create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  primary_color text default '#0F4C81',
  region text,
  district text,
  subscription_plan text not null default 'starter'
    check (subscription_plan in ('starter', 'professional', 'enterprise', 'custom')),
  subscription_status text not null default 'trialing'
    check (subscription_status in ('trialing', 'active', 'past_due', 'canceled')),
  trial_ends_at timestamptz default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.schools is 'One row per tenant school. Root of the multi-tenant hierarchy.';

-- ---------------------------------------------------------------------------
-- profiles (one row per authenticated user, extends auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  school_id uuid references public.schools (id) on delete cascade,
  role text not null check (
    role in (
      'super_admin',
      'school_owner',
      'headmaster',
      'assistant_headmaster',
      'administrator',
      'accountant',
      'teacher',
      'class_teacher',
      'parent',
      'student',
      'receptionist',
      'librarian',
      'transport_officer',
      'nurse',
      'store_keeper',
      'security'
    )
  ),
  full_name text not null,
  avatar_url text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- Only super_admin may have a null school_id (platform-level staff).
  constraint profiles_school_required_unless_super_admin
    check (role = 'super_admin' or school_id is not null)
);

comment on table public.profiles is 'App-level identity + role + tenant for each auth.users row.';

create index profiles_school_id_idx on public.profiles (school_id);

-- ---------------------------------------------------------------------------
-- audit_logs (generic append-only audit trail)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.schools (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  changes jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_school_id_idx on public.audit_logs (school_id);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so they can read `profiles` without
-- triggering RLS recursion when used inside other tables' policies).
-- ---------------------------------------------------------------------------
create or replace function public.current_school_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger schools_set_updated_at
  before update on public.schools
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- School Owner self-signup: auth.users row -> schools row + profiles row.
-- Client calls supabase.auth.signUp() with user_metadata:
--   { full_name, school_name, signup_role: 'school_owner' }
-- This trigger turns that single call into a fully provisioned tenant.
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
begin
  if meta ->> 'signup_role' = 'school_owner' then
    base_slug := lower(regexp_replace(coalesce(meta ->> 'school_name', 'school'), '[^a-zA-Z0-9]+', '-', 'g'));
    candidate_slug := base_slug;
    while exists (select 1 from public.schools where slug = candidate_slug) loop
      suffix := suffix + 1;
      candidate_slug := base_slug || '-' || suffix::text;
    end loop;

    insert into public.schools (name, slug)
    values (coalesce(meta ->> 'school_name', 'Untitled School'), candidate_slug)
    returning id into new_school_id;

    insert into public.profiles (id, school_id, role, full_name)
    values (new.id, new_school_id, 'school_owner', coalesce(meta ->> 'full_name', new.email));
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;

-- schools: super_admin sees every school; everyone else sees only their own.
create policy schools_select on public.schools
  for select using (
    public.is_super_admin() or id = public.current_school_id()
  );

create policy schools_update on public.schools
  for update using (
    public.is_super_admin()
    or (id = public.current_school_id() and public.current_role() = 'school_owner')
  );

-- profiles: super_admin sees everyone; users see profiles in their own school
-- plus always their own row (covers the moment before school_id is set).
create policy profiles_select on public.profiles
  for select using (
    public.is_super_admin()
    or id = auth.uid()
    or school_id = public.current_school_id()
  );

create policy profiles_update_self on public.profiles
  for update using (id = auth.uid());

create policy profiles_manage_by_school_admins on public.profiles
  for update using (
    school_id = public.current_school_id()
    and public.current_role() in ('school_owner', 'headmaster', 'administrator')
  );

create policy profiles_insert_by_school_admins on public.profiles
  for insert with check (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.current_role() in ('school_owner', 'headmaster', 'administrator')
    )
  );

-- audit_logs: readable within the same school; writes happen via
-- security-definer functions/edge functions only (no direct insert policy).
create policy audit_logs_select on public.audit_logs
  for select using (
    public.is_super_admin() or school_id = public.current_school_id()
  );

-- ---------------------------------------------------------------------------
-- Table-level grants. RLS policies above only ever get evaluated once the
-- base Postgres privilege allows the operation, so anon/authenticated need
-- explicit CRUD grants here; row-level access is then governed entirely by
-- the policies, not by which columns/rows the grant "looks like" it allows.
-- Applies to future tables too, so later modules don't need to repeat this.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated;
grant all on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public
  grant all on sequences to service_role;
