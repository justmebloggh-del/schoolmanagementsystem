-- Fix: 0027 re-defined handle_new_user() from the 0001 version and so dropped
-- what 0002/0009 added: the school join_code (NOT NULL, so school-owner sign-up
-- failed on a fresh database), profile email/is_active, and the staff
-- `join_school` path. This merges both: join_code + email + join_school from
-- 0009, referral_code lookup from 0027.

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
  referrer_id uuid;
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

    if meta ->> 'referral_code' is not null then
      select id into referrer_id from public.schools where referral_code = upper(meta ->> 'referral_code');
    end if;

    insert into public.schools (name, slug, join_code, referred_by_school_id)
    values (
      coalesce(meta ->> 'school_name', 'Untitled School'),
      candidate_slug,
      public.generate_join_code(),
      referrer_id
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
