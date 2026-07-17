-- Gaffer: Staff / Teachers module.
-- No new tables — profiles already models every staff member (identity,
-- role, school). This just adds the fields a staff directory needs:
-- an email (profiles has no email today; it lives on auth.users, which
-- isn't queryable from the client), job title, department, and start date.
--
-- Deactivating a staff member reuses `deleted_at` (soft-delete), not
-- `is_active` — is_active already means "this join request was approved"
-- and is what the Settings pending-requests list filters on. Overloading
-- it for "this staff member left" would make a deactivated staff member
-- indistinguishable from a brand-new pending join request.
alter table public.profiles
  add column email text,
  add column job_title text,
  add column department text,
  add column employment_date date;

-- Backfill for any profiles created before this migration.
update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id and p.email is null;

-- Populate email going forward for both signup paths.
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

    insert into public.profiles (id, school_id, role, full_name, email, is_active)
    values (new.id, new_school_id, 'school_owner', coalesce(meta ->> 'full_name', new.email), new.email, true);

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

    insert into public.profiles (id, school_id, role, full_name, email, is_active)
    values (new.id, target_school_id, requested_role, coalesce(meta ->> 'full_name', new.email), new.email, false);
  end if;

  return new;
end;
$$;

-- The Staff module lets school_owner/headmaster/administrator edit any
-- profile in their school, including its role (profiles_manage_by_school_
-- admins, from 0001). That policy's implicit WITH CHECK can't express
-- "block only when the role *column* changes to school_owner/super_admin"
-- — a plain predicate on the new row can't distinguish "role changed to X"
-- from "role already was X and something else changed" without comparing
-- OLD and NEW, which RLS policies can't do but triggers can.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role != old.role and new.role in ('school_owner', 'super_admin') then
    raise exception 'Cannot change a profile''s role to % through this action', new.role;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Fix a pre-existing inconsistency surfaced by building the Staff module:
-- is_student_data_manager() (0002) already includes assistant_headmaster,
-- but these three profile-management policies (0001/0003) didn't — meaning
-- an assistant_headmaster could see admin-only UI (Dashboard's isAdmin
-- checks it) but have the actual approve/edit/reject actions silently
-- rejected by RLS. Standardizing all four on the same role set.
drop policy if exists profiles_manage_by_school_admins on public.profiles;
create policy profiles_manage_by_school_admins on public.profiles
  for update using (
    school_id = public.current_school_id()
    and public.current_role() in ('school_owner', 'headmaster', 'assistant_headmaster', 'administrator')
  );

drop policy if exists profiles_insert_by_school_admins on public.profiles;
create policy profiles_insert_by_school_admins on public.profiles
  for insert with check (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.current_role() in ('school_owner', 'headmaster', 'assistant_headmaster', 'administrator')
    )
  );

drop policy if exists profiles_delete_pending_by_admins on public.profiles;
create policy profiles_delete_pending_by_admins on public.profiles
  for delete using (
    is_active = false
    and school_id = public.current_school_id()
    and public.current_role() in ('school_owner', 'headmaster', 'assistant_headmaster', 'administrator')
  );
