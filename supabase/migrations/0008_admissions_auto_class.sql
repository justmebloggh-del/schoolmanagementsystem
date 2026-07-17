-- Gaffer: auto-assign a class on admission approval instead of requiring the
-- reviewer to manually pick one. Matches the application's
-- applying_for_level (free text, e.g. "JHS 2") against an existing class's
-- level or name for this school. p_class_id, when explicitly passed, still
-- overrides the auto-match.
--
-- p_auto_match distinguishes "no explicit choice was made" (true — the
-- caller didn't specify a class, so guess one) from "explicitly no class"
-- (false — a UI that already resolved/showed the match, and whose current
-- selection — matched, overridden, or cleared to unassigned — is the
-- reviewer's final explicit decision, so it must not be silently
-- overwritten by re-running the match here).
-- CREATE OR REPLACE only replaces a function with matching argument types;
-- adding p_auto_match changes the signature, so without this drop we'd end
-- up with the old 2-arg version still callable (and still missing the
-- auto-match/override-safety logic) alongside the new one.
drop function if exists public.approve_admission(uuid, uuid);

create or replace function public.approve_admission(
  p_admission_id uuid,
  p_class_id uuid default null,
  p_auto_match boolean default true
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
  resolved_class_id uuid;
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

  resolved_class_id := p_class_id;

  if p_auto_match and resolved_class_id is null and app.applying_for_level is not null then
    select id into resolved_class_id
    from public.classes
    where school_id = app.school_id
      and (lower(level) = lower(app.applying_for_level) or lower(name) = lower(app.applying_for_level))
    order by created_at
    limit 1;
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
    app.date_of_birth, resolved_class_id,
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

grant execute on function public.approve_admission(uuid, uuid, boolean) to authenticated;
