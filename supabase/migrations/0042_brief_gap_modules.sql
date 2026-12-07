-- Gaffer: gap-fill modules from the product brief.
-- Proof-of-payment queue + receipts, incident records, exeats, enrolment
-- checklist, admissions waitlist, staff documents and staff clock-in.
-- NOT applied automatically: review, then apply to staging first.

-- ---------------------------------------------------------------------------
-- Payment proofs and receipts (fees never pass through Gaffer: staff record
-- the proof a parent sends, the bursar confirms, a receipt is issued).
-- ---------------------------------------------------------------------------
create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  fee_structure_id uuid references public.fee_structures (id) on delete set null,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null default 'mobile_money' check (method in ('cash', 'bank_transfer', 'mobile_money', 'cheque', 'other')),
  reference text,
  proof_path text,
  status text not null default 'proof_submitted' check (status in ('proof_submitted', 'confirmed', 'rejected')),
  rejection_reason text,
  fee_payment_id uuid references public.fee_payments (id) on delete set null,
  submitted_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_proofs_school_status_idx on public.payment_proofs (school_id, status);
create index payment_proofs_student_idx on public.payment_proofs (student_id);
create trigger payment_proofs_set_updated_at before update on public.payment_proofs
  for each row execute function public.set_updated_at();

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  receipt_no integer not null,
  fee_payment_id uuid not null unique references public.fee_payments (id) on delete restrict,
  issued_at timestamptz not null default now(),
  unique (school_id, receipt_no)
);

-- Sequential, never reused: serialised per school with an advisory lock.
create or replace function public.next_receipt_no(p_school uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtext('receipt:' || p_school::text));
  select coalesce(max(receipt_no), 0) + 1 into n from public.receipts where school_id = p_school;
  return n;
end;
$$;
revoke execute on function public.next_receipt_no(uuid) from public, anon, authenticated;

alter table public.payment_proofs enable row level security;
alter table public.receipts enable row level security;

create policy payment_proofs_all on public.payment_proofs for all
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant','receptionist']))
  with check (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant','receptionist']));

create policy receipts_select on public.receipts for select
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant']));

-- Confirm: create the payment, issue the receipt, mark the proof, atomically.
create or replace function public.confirm_payment_proof(p_proof_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  pr public.payment_proofs;
  pay_id uuid;
  no integer;
begin
  if not public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant']) then
    raise exception 'Not authorized to confirm payments';
  end if;
  select * into pr from public.payment_proofs
    where id = p_proof_id and school_id = public.current_school_id() for update;
  if not found then raise exception 'Proof not found'; end if;
  if pr.status <> 'proof_submitted' then raise exception 'Proof already %', pr.status; end if;

  insert into public.fee_payments (school_id, student_id, fee_structure_id, amount, method, reference, recorded_by)
  values (pr.school_id, pr.student_id, pr.fee_structure_id, pr.amount, pr.method, pr.reference, auth.uid())
  returning id into pay_id;

  no := public.next_receipt_no(pr.school_id);
  insert into public.receipts (school_id, receipt_no, fee_payment_id) values (pr.school_id, no, pay_id);

  update public.payment_proofs
    set status = 'confirmed', fee_payment_id = pay_id, reviewed_by = auth.uid(), reviewed_at = now()
    where id = pr.id;
  return no;
end;
$$;
grant execute on function public.confirm_payment_proof(uuid) to authenticated;

create or replace function public.reject_payment_proof(p_proof_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','accountant']) then
    raise exception 'Not authorized to reject payments';
  end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'A reason is required'; end if;
  update public.payment_proofs
    set status = 'rejected', rejection_reason = p_reason, reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_proof_id and school_id = public.current_school_id() and status = 'proof_submitted';
  if not found then raise exception 'Proof not found or already reviewed'; end if;
end;
$$;
grant execute on function public.reject_payment_proof(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Incident records
-- ---------------------------------------------------------------------------
create table public.incident_records (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  incident_date date not null default current_date,
  kind text not null default 'accident' check (kind in ('accident', 'behaviour')),
  location text,
  description text not null,
  action_taken text,
  status text not null default 'awaiting_signoff' check (status in ('awaiting_signoff', 'signed_off')),
  parent_notified boolean not null default false,
  recorded_by uuid references public.profiles (id) on delete set null,
  signed_off_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index incident_records_school_idx on public.incident_records (school_id, incident_date desc);
create trigger incident_records_set_updated_at before update on public.incident_records
  for each row execute function public.set_updated_at();
create trigger incident_records_audit_log after insert or update or delete on public.incident_records
  for each row execute function public.log_audit_event();
alter table public.incident_records enable row level security;
create policy incident_records_all on public.incident_records for all
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','nurse','teacher','class_teacher']))
  with check (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','nurse','teacher','class_teacher']));

-- Sickness records reuse health_visits; track whether the parent was told.
alter table public.health_visits add column if not exists parent_notified boolean not null default false;

-- ---------------------------------------------------------------------------
-- Exeats (boarders leaving and returning)
-- ---------------------------------------------------------------------------
create table public.exeats (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  reason text,
  departed_at timestamptz not null default now(),
  expected_return_at timestamptz,
  returned_at timestamptz,
  collected_by text,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index exeats_school_idx on public.exeats (school_id, departed_at desc);
alter table public.exeats enable row level security;
create policy exeats_all on public.exeats for all
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','nurse','security','receptionist']))
  with check (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator','nurse','security','receptionist']));

-- ---------------------------------------------------------------------------
-- Enrolment checklist
-- ---------------------------------------------------------------------------
create table public.enrolment_checklist_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  label text not null,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index enrolment_checklist_student_idx on public.enrolment_checklist_items (student_id);
alter table public.enrolment_checklist_items enable row level security;
create policy enrolment_checklist_all on public.enrolment_checklist_items for all
  using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());

-- ---------------------------------------------------------------------------
-- Admissions waitlist (admissions.status is write-protected, so the queue
-- lives beside it).
-- ---------------------------------------------------------------------------
create table public.admission_waitlist (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  admission_id uuid not null unique references public.admissions (id) on delete cascade,
  level text not null,
  position integer not null,
  offered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (school_id, level, position)
);
alter table public.admission_waitlist enable row level security;
create policy admission_waitlist_all on public.admission_waitlist for all
  using (school_id = public.current_school_id() and public.is_student_data_manager())
  with check (school_id = public.current_school_id() and public.is_student_data_manager());

create or replace function public.add_to_waitlist(p_admission_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  a record;
  pos integer;
begin
  if not public.is_student_data_manager() then raise exception 'Not authorized'; end if;
  select id, school_id, coalesce(applying_for_level, 'Unspecified') as lvl into a
    from public.admissions where id = p_admission_id and school_id = public.current_school_id();
  if not found then raise exception 'Application not found'; end if;
  perform pg_advisory_xact_lock(hashtext('waitlist:' || a.school_id::text || a.lvl));
  select coalesce(max(position), 0) + 1 into pos from public.admission_waitlist
    where school_id = a.school_id and level = a.lvl;
  insert into public.admission_waitlist (school_id, admission_id, level, position)
    values (a.school_id, a.id, a.lvl, pos)
    on conflict (admission_id) do nothing;
  return pos;
end;
$$;
grant execute on function public.add_to_waitlist(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Staff documents (with expiry) and clock-in
-- ---------------------------------------------------------------------------
create table public.staff_documents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  doc_type text not null check (doc_type in ('certificate', 'contract', 'id_card', 'licence', 'other')),
  title text not null,
  expires_on date,
  file_path text,
  created_at timestamptz not null default now()
);
create index staff_documents_school_expiry_idx on public.staff_documents (school_id, expires_on);
alter table public.staff_documents enable row level security;
create policy staff_documents_all on public.staff_documents for all
  using (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator']))
  with check (school_id = public.current_school_id()
    and public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator']));

create table public.staff_clockings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  created_at timestamptz not null default now()
);
create index staff_clockings_school_idx on public.staff_clockings (school_id, clock_in desc);
alter table public.staff_clockings enable row level security;
create policy staff_clockings_select on public.staff_clockings for select
  using (school_id = public.current_school_id()
    and (profile_id = auth.uid()
      or public.has_any_role(array['school_owner','headmaster','assistant_headmaster','administrator'])));
create policy staff_clockings_insert on public.staff_clockings for insert
  with check (school_id = public.current_school_id() and profile_id = auth.uid() and public.is_staff_member());
create policy staff_clockings_update on public.staff_clockings for update
  using (school_id = public.current_school_id() and profile_id = auth.uid())
  with check (school_id = public.current_school_id() and profile_id = auth.uid());
