-- Gaffer: capture a referral code at school-owner sign-up.
-- Re-defines handle_new_user() (0001) to also look up an optional
-- `referral_code` in the sign-up metadata and link the new school's
-- referred_by_school_id — the actual reward is granted later, the first
-- time the referred school's payment succeeds (features/billing/invoicing.ts).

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

    insert into public.schools (name, slug, referred_by_school_id)
    values (coalesce(meta ->> 'school_name', 'Untitled School'), candidate_slug, referrer_id)
    returning id into new_school_id;

    insert into public.profiles (id, school_id, role, full_name)
    values (new.id, new_school_id, 'school_owner', coalesce(meta ->> 'full_name', new.email));
  end if;

  return new;
end;
$$;
