-- Tenant isolation and payment-proof flow. Runs in one transaction and rolls back.
-- Run: docker exec -i supabase_db_schoolmanagementsystem psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/tenant_isolation.sql
begin;

create temp table ids (k text primary key, v uuid);
grant all on ids to public;

-- Two schools, each signs up an owner (handle_new_user creates school + profile).
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@test.local',
      '{"full_name":"Owner A","school_name":"School A","signup_role":"school_owner"}', now(), now()),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@test.local',
      '{"full_name":"Owner B","school_name":"School B","signup_role":"school_owner"}', now(), now());
  insert into ids values ('a', a), ('b', b);
end $$;

-- As the superuser, create a student for each school (no insert RLS in the way).
do $$
declare sa uuid; sb uuid; stu_a uuid; stu_b uuid;
begin
  select school_id into sa from public.profiles where id = (select v from ids where k='a');
  select school_id into sb from public.profiles where id = (select v from ids where k='b');
  if sa is null or sb is null or sa = sb then raise exception 'FAIL: schools not created distinctly'; end if;
  insert into public.students (school_id, first_name, last_name, student_code)
    values (sa, 'Ama', 'Mensah', 'A-001') returning id into stu_a;
  insert into public.students (school_id, first_name, last_name, student_code)
    values (sb, 'Kofi', 'Owusu', 'B-001') returning id into stu_b;
  insert into ids values ('sa', sa), ('sb', sb), ('stu_a', stu_a), ('stu_b', stu_b);
end $$;

-- Act as owner A.
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', (select v from ids where k='a'), 'role', 'authenticated')::text, true);

-- 1. A cannot read B's student.
do $$ begin
  if exists (select 1 from public.students where id = (select v from ids where k='stu_b')) then
    raise exception 'FAIL: school A can read school B student'; end if;
  if not exists (select 1 from public.students where id = (select v from ids where k='stu_a')) then
    raise exception 'FAIL: school A cannot read its own student'; end if;
end $$;

-- 2. A cannot create a proof for B's student under B's school id.
do $$ begin
  begin
    insert into public.payment_proofs (school_id, student_id, amount)
      values ((select v from ids where k='sb'), (select v from ids where k='stu_b'), 50);
    raise exception 'FAIL: cross-tenant insert allowed';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- 3. Proof, confirm, receipt: sequential numbering, no double confirm.
do $$
declare p1 uuid; p2 uuid; n1 int; n2 int; stu uuid := (select v from ids where k='stu_a');
begin
  insert into public.payment_proofs (student_id, amount, reference) values (stu, 150.50, 'MM-1') returning id into p1;
  insert into public.payment_proofs (student_id, amount, reference) values (stu, 20, 'MM-2') returning id into p2;
  n1 := public.confirm_payment_proof(p1);
  n2 := public.confirm_payment_proof(p2);
  if n2 <> n1 + 1 then raise exception 'FAIL: receipts not sequential (% then %)', n1, n2; end if;
  begin
    perform public.confirm_payment_proof(p1);
    raise exception 'FAIL: double confirm allowed';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  if (select count(*) from public.fee_payments where student_id = stu) <> 2 then
    raise exception 'FAIL: expected 2 payments'; end if;
end $$;

-- 4. Reject needs a reason.
do $$
declare p uuid;
begin
  insert into public.payment_proofs (student_id, amount) values ((select v from ids where k='stu_a'), 10) returning id into p;
  begin
    perform public.reject_payment_proof(p, '');
    raise exception 'FAIL: reject without reason allowed';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  perform public.reject_payment_proof(p, 'Amount does not match');
end $$;

-- 5. Waitlist positions increase per level; a second add is idempotent.
do $$
declare a1 uuid; pos1 int; pos1b int;
begin
  insert into public.admissions (first_name, last_name, applying_for_level, guardian_name, guardian_phone)
    values ('Esi', 'Boateng', 'KG 1', 'Mrs Boateng', '0240000000') returning id into a1;
  pos1 := public.add_to_waitlist(a1);
  pos1b := public.add_to_waitlist(a1);
  if pos1 <> 1 then raise exception 'FAIL: first waitlist position is %', pos1; end if;
  if (select count(*) from public.admission_waitlist where admission_id = a1) <> 1 then
    raise exception 'FAIL: duplicate waitlist row'; end if;
end $$;

-- 6. Owner B sees none of A's new rows.
select set_config('request.jwt.claims',
  json_build_object('sub', (select v from ids where k='b'), 'role', 'authenticated')::text, true);
do $$ begin
  if exists (select 1 from public.payment_proofs) then raise exception 'FAIL: B sees A proofs'; end if;
  if exists (select 1 from public.receipts) then raise exception 'FAIL: B sees A receipts'; end if;
  if exists (select 1 from public.admission_waitlist) then raise exception 'FAIL: B sees A waitlist'; end if;
  if exists (select 1 from public.fee_payments) then raise exception 'FAIL: B sees A payments'; end if;
end $$;

-- 7. Anonymous users see nothing and cannot confirm payments.
reset role;
set local role anon;
do $$ begin
  if exists (select 1 from public.payment_proofs) then raise exception 'FAIL: anon reads proofs'; end if;
  begin
    perform public.confirm_payment_proof(gen_random_uuid());
    raise exception 'FAIL: anon confirmed a proof';
  exception when insufficient_privilege then null;
           when raise_exception then if sqlerrm like 'FAIL%' then raise; end if;
  end;
end $$;

reset role;
select 'ALL TENANT ISOLATION CHECKS PASSED' as result;
rollback;
