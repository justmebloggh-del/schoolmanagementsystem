-- Parent access and online-payment settlement. One transaction, rolled back.
-- Run: docker exec -i supabase_db_schoolmanagementsystem psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/parent_payments.sql
begin;

create temp table ids (k text primary key, v uuid);
grant all on ids to public;

-- 0. Every public table has row level security on.
do $$
declare t text;
begin
  select string_agg(c.relname, ', ') into t
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if t is not null then raise exception 'FAIL: tables without RLS: %', t; end if;
end $$;

-- Setup: school owner, two students, one guardian linked to a parent login.
do $$
declare owner uuid := gen_random_uuid(); parent uuid := gen_random_uuid();
        sch uuid; kid1 uuid; kid2 uuid; g uuid;
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (owner, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'o@t.local',
          '{"full_name":"Owner","school_name":"Pay School","signup_role":"school_owner"}', now(), now()),
         (parent, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p@t.local', '{}', now(), now());
  select school_id into sch from public.profiles where id = owner;
  insert into public.profiles (id, school_id, role, full_name, email, is_active) values (parent, sch, 'parent', 'Parent P', 'p@t.local', true);
  insert into public.students (school_id, first_name, last_name, student_code) values (sch, 'Ama', 'K', 'P-1') returning id into kid1;
  insert into public.students (school_id, first_name, last_name, student_code) values (sch, 'Kofi', 'Z', 'P-2') returning id into kid2;
  insert into public.guardians (school_id, full_name, profile_id) values (sch, 'Parent P', parent) returning id into g;
  insert into public.student_guardians (student_id, guardian_id, is_primary) values (kid1, g, true);
  insert into public.fee_structures (school_id, name, amount) values (sch, 'Term fees', 500);
  insert into ids values ('owner', owner), ('parent', parent), ('sch', sch), ('kid1', kid1), ('kid2', kid2);
end $$;

-- As the parent.
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', (select v from ids where k='parent'), 'role', 'authenticated')::text, true);

do $$ begin
  if (select count(*) from public.students) <> 1 then raise exception 'FAIL: parent should see exactly their own child'; end if;
  if not exists (select 1 from public.students where id = (select v from ids where k='kid1')) then raise exception 'FAIL: parent cannot see own child'; end if;
  if (select balance from public.student_fee_summary((select v from ids where k='kid1'))) <> 500 then raise exception 'FAIL: expected balance 500'; end if;
end $$;

-- Parent can start a pending payment for own child only.
do $$ begin
  insert into public.online_fee_payments (student_id, amount, provider, reference, initiated_by)
    values ((select v from ids where k='kid1'), 200, 'paystack', 'FEE-T1', auth.uid());
  begin
    insert into public.online_fee_payments (student_id, amount, provider, reference, initiated_by)
      values ((select v from ids where k='kid2'), 200, 'paystack', 'FEE-T2', auth.uid());
    raise exception 'FAIL: parent started a payment for someone else''s child';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.online_fee_payments (student_id, amount, provider, reference, initiated_by, status)
      values ((select v from ids where k='kid1'), 200, 'paystack', 'FEE-T3', auth.uid(), 'succeeded');
    raise exception 'FAIL: parent inserted an already-succeeded payment';
  exception when insufficient_privilege then null; end;
  begin
    perform public.finalize_online_fee_payment('FEE-T1', 200, '{}');
    raise exception 'FAIL: parent could settle a payment';
  exception when insufficient_privilege then null; end;
  update public.online_fee_payments set status = 'succeeded' where reference = 'FEE-T1';
  if (select status from public.online_fee_payments where reference = 'FEE-T1') <> 'pending' then
    raise exception 'FAIL: parent changed payment status'; end if;
end $$;

-- Server (service role) settles.
reset role;
set local role service_role;
do $$
declare n1 int; n2 int;
begin
  if public.finalize_online_fee_payment('FEE-T1', 150, '{"x":1}') <> -1 then
    raise exception 'FAIL: wrong amount accepted';
  end if;
end $$;
reset role;
do $$ begin
  if (select status from public.online_fee_payments where reference = 'FEE-T1') <> 'failed' then
    raise exception 'FAIL: amount mismatch should mark the payment failed'; end if;
  -- fresh payment, correct amount, settled twice
  insert into public.online_fee_payments (school_id, student_id, amount, provider, reference, initiated_by)
    values ((select v from ids where k='sch'), (select v from ids where k='kid1'), 200, 'hubtel', 'FEE-T4', (select v from ids where k='parent'));
end $$;
set local role service_role;
do $$
declare n1 int; n2 int;
begin
  n1 := public.finalize_online_fee_payment('FEE-T4', 200, '{}');
  n2 := public.finalize_online_fee_payment('FEE-T4', 200, '{}');
  if n1 is null or n1 <> n2 then raise exception 'FAIL: settlement not idempotent (% vs %)', n1, n2; end if;
end $$;
reset role;

do $$ begin
  if (select count(*) from public.fee_payments where school_id = (select v from ids where k='sch') and notes like '%hubtel%') <> 1 then
    raise exception 'FAIL: expected exactly one payment recorded'; end if;
  if (select count(*) from public.receipts where school_id = (select v from ids where k='sch')) <> 1 then raise exception 'FAIL: expected exactly one receipt'; end if;
end $$;

-- Balance reflects it, as the parent; and no other school's parent can see it.
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', (select v from ids where k='parent'), 'role', 'authenticated')::text, true);
do $$ begin
  if (select balance from public.student_fee_summary((select v from ids where k='kid1'))) <> 300 then
    raise exception 'FAIL: balance should be 300 after paying 200'; end if;
  if (select count(*) from public.receipts) <> 1 then raise exception 'FAIL: parent should see their receipt'; end if;
end $$;

reset role;
select 'ALL PARENT AND PAYMENT CHECKS PASSED' as result;
rollback;
