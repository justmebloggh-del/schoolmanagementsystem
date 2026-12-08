-- Gaffer: parent accounts, online school-fee payments (Paystack, Hubtel),
-- result release, and a fee balance function.
-- Parent accounts are profiles with role 'parent' linked to a guardian record.

-- ---------------------------------------------------------------------------
-- Parents link to guardians
-- ---------------------------------------------------------------------------
alter table public.guardians
  add column if not exists profile_id uuid unique references public.profiles (id) on delete set null;

create or replace function public.is_guardian_of(p_student uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = p_student
      and g.profile_id = auth.uid()
      and g.deleted_at is null
  );
$$;
grant execute on function public.is_guardian_of(uuid) to authenticated;

create policy guardians_select_self on public.guardians
  for select using (profile_id = auth.uid());

create policy student_guardians_select_self on public.student_guardians
  for select using (
    exists (select 1 from public.guardians g where g.id = student_guardians.guardian_id and g.profile_id = auth.uid())
  );

create policy students_select_guardian on public.students
  for select using (public.is_guardian_of(id));

create policy fee_payments_select_guardian on public.fee_payments
  for select using (public.is_guardian_of(student_id));

create policy receipts_select_guardian on public.receipts
  for select using (
    exists (select 1 from public.fee_payments fp where fp.id = receipts.fee_payment_id and public.is_guardian_of(fp.student_id))
  );

create policy attendance_records_select_guardian on public.attendance_records
  for select using (public.is_guardian_of(student_id));

-- ---------------------------------------------------------------------------
-- Results reach parents only after the school releases them.
-- ---------------------------------------------------------------------------
create table public.report_releases (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  released_by uuid references public.profiles (id) on delete set null,
  released_at timestamptz not null default now(),
  unique (term_id, class_id)
);
alter table public.report_releases enable row level security;
create policy report_releases_select on public.report_releases for select
  using (school_id = public.current_school_id());
create policy report_releases_manage on public.report_releases for all
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator']))
  with check (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator']));

create policy subject_scores_select_guardian on public.subject_scores
  for select using (
    public.is_guardian_of(student_id)
    and exists (select 1 from public.report_releases r where r.term_id = subject_scores.term_id and r.class_id = subject_scores.class_id)
  );

create policy report_card_remarks_select_guardian on public.report_card_remarks
  for select using (
    public.is_guardian_of(student_id)
    and exists (
      select 1 from public.report_releases r
      join public.students s on s.id = report_card_remarks.student_id
      where r.term_id = report_card_remarks.term_id and r.class_id = s.class_id
    )
  );

-- ---------------------------------------------------------------------------
-- Where each school's online payments settle. Gaffer never holds fee money:
-- Paystack uses the school's own subaccount (split settlement), Hubtel the
-- school's own POS. Online payment is off until a school configures it.
-- ---------------------------------------------------------------------------
alter table public.schools
  add column if not exists online_payments_enabled boolean not null default false,
  add column if not exists paystack_subaccount_code text,
  add column if not exists hubtel_pos_id text;

-- ---------------------------------------------------------------------------
-- Balance: all current fee structures that apply to the student's class, less
-- recorded payments. Archive old structures (deleted_at) when a term ends.
-- ---------------------------------------------------------------------------
create or replace function public.student_fee_summary(p_student uuid)
returns table (charged numeric, paid numeric, balance numeric)
language sql
stable
set search_path = public
as $$
  with s as (select id, class_id from public.students where id = p_student),
  c as (
    select coalesce(sum(f.amount), 0) as charged
    from public.fee_structures f, s
    where f.deleted_at is null and (f.class_id is null or f.class_id = s.class_id)
  ),
  p as (select coalesce(sum(amount), 0) as paid from public.fee_payments where student_id = p_student)
  select c.charged, p.paid, greatest(c.charged - p.paid, 0) from c, p;
$$;
grant execute on function public.student_fee_summary(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Online payments
-- ---------------------------------------------------------------------------
create table public.online_fee_payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'GHS',
  provider text not null check (provider in ('paystack', 'hubtel')),
  reference text not null unique,
  provider_reference text,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  payer_phone text,
  payer_email text,
  failure_reason text,
  fee_payment_id uuid references public.fee_payments (id) on delete set null,
  raw_payload jsonb,
  initiated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index online_fee_payments_school_idx on public.online_fee_payments (school_id, created_at desc);
create index online_fee_payments_student_idx on public.online_fee_payments (student_id);
alter table public.online_fee_payments enable row level security;

create policy online_fee_payments_select on public.online_fee_payments for select
  using (
    (school_id = public.current_school_id()
      and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant']))
    or public.is_guardian_of(student_id)
  );
-- A parent may start a payment for their own child, only as pending. Settling
-- (success or failure) is done by the server with the service role after the
-- provider confirms; no client policy can update a row.
create policy online_fee_payments_insert on public.online_fee_payments for insert
  with check (
    status = 'pending'
    and fee_payment_id is null
    and initiated_by = auth.uid()
    and public.is_guardian_of(student_id)
    and school_id = public.current_school_id()
  );

-- Settle: idempotent, amount-checked, one receipt per payment. Returns the receipt
-- number, or -1 when the provider amount does not match (the payment is marked
-- failed and kept for review; raising would roll that record back).
create or replace function public.finalize_online_fee_payment(p_reference text, p_amount numeric, p_raw jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.online_fee_payments;
  pay_id uuid;
  no integer;
begin
  select * into o from public.online_fee_payments where reference = p_reference for update;
  if not found then raise exception 'Unknown payment reference'; end if;

  if o.status = 'succeeded' then
    select r.receipt_no into no from public.receipts r where r.fee_payment_id = o.fee_payment_id;
    return no;
  end if;

  if p_amount is distinct from o.amount then
    update public.online_fee_payments
      set status = 'failed', failure_reason = 'Amount mismatch: expected ' || o.amount || ', provider reported ' || coalesce(p_amount::text, 'none'),
          raw_payload = p_raw, settled_at = now()
      where id = o.id;
    return -1;
  end if;

  insert into public.fee_payments (school_id, student_id, amount, method, reference, notes, recorded_by)
  values (o.school_id, o.student_id, o.amount, 'mobile_money', coalesce(o.provider_reference, o.reference),
          'Online payment via ' || o.provider, o.initiated_by)
  returning id into pay_id;

  no := public.next_receipt_no(o.school_id);
  insert into public.receipts (school_id, receipt_no, fee_payment_id) values (o.school_id, no, pay_id);

  update public.online_fee_payments
    set status = 'succeeded', fee_payment_id = pay_id, raw_payload = p_raw, settled_at = now()
    where id = o.id;
  return no;
end;
$$;
revoke execute on function public.finalize_online_fee_payment(text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.finalize_online_fee_payment(text, numeric, jsonb) to service_role;

create or replace function public.fail_online_fee_payment(p_reference text, p_reason text, p_raw jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  update public.online_fee_payments
    set status = 'failed', failure_reason = p_reason, raw_payload = p_raw, settled_at = now()
    where reference = p_reference and status = 'pending';
$$;
revoke execute on function public.fail_online_fee_payment(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.fail_online_fee_payment(text, text, jsonb) to service_role;
