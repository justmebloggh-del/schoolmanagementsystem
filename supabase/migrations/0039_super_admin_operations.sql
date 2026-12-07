-- Gaffer: Super Admin operations center (school directory, suspend/
-- reactivate, billing-config admin UI, platform-wide audit trail).
--
-- Design notes:
-- * Platform suspension (Gaffer suspending a school for abuse/non-payment)
--   is kept deliberately separate from subscription_status ("paused" is a
--   school's own self-service choice). schools.platform_suspended_at takes
--   precedence over billing state in the access gate regardless of what
--   subscription_status says.
-- * billing_plans/billing_plan_prices/tax_rates/payment_providers/coupons
--   have no school_id column, so the existing log_audit_event() trigger
--   (0006_audit_logging.sql, which reads NEW/OLD.school_id) cannot be
--   attached to them. platform_audit_logs is a school_id-less sibling of
--   audit_logs for exactly these tables.
-- * super_admin_school_metrics() does the cross-tenant student/teacher/
--   storage/last-activity aggregation in one security-definer call rather
--   than loosening students_select RLS (which intentionally has no
--   super_admin bypass today) or querying storage.objects/auth.users from
--   the client, neither of which PostgREST exposes directly.

-- ---------------------------------------------------------------------------
-- Platform suspension (independent of subscription_status)
-- ---------------------------------------------------------------------------

alter table public.schools
  add column platform_suspended_at timestamptz,
  add column platform_suspension_reason text;

-- ---------------------------------------------------------------------------
-- Platform-catalog audit trail (tables with no school_id)
-- ---------------------------------------------------------------------------

create table public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  changes jsonb,
  created_at timestamptz not null default now()
);

alter table public.platform_audit_logs enable row level security;

create policy platform_audit_logs_select on public.platform_audit_logs
  for select using (public.is_super_admin());

create or replace function public.log_platform_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  changes_json jsonb;
begin
  if TG_OP = 'DELETE' then
    rec := OLD;
    changes_json := to_jsonb(OLD);
  elsif TG_OP = 'UPDATE' then
    rec := NEW;
    changes_json := to_jsonb(NEW) - 'updated_at';
  else
    rec := NEW;
    changes_json := to_jsonb(NEW);
  end if;

  insert into public.platform_audit_logs (actor_id, action, table_name, record_id, changes)
  values (auth.uid(), TG_OP, TG_TABLE_NAME, rec.id, changes_json);

  return rec;
end;
$$;

create trigger billing_plans_platform_audit
  after insert or update or delete on public.billing_plans
  for each row execute function public.log_platform_audit_event();

create trigger billing_plan_prices_platform_audit
  after insert or update or delete on public.billing_plan_prices
  for each row execute function public.log_platform_audit_event();

create trigger tax_rates_platform_audit
  after insert or update or delete on public.tax_rates
  for each row execute function public.log_platform_audit_event();

create trigger payment_providers_platform_audit
  after insert or update or delete on public.payment_providers
  for each row execute function public.log_platform_audit_event();

create trigger coupons_platform_audit
  after insert or update or delete on public.coupons
  for each row execute function public.log_platform_audit_event();

-- ---------------------------------------------------------------------------
-- Cross-tenant directory metrics (paginated, filtered in SQL)
-- ---------------------------------------------------------------------------

create or replace function public.super_admin_school_metrics(
  p_search text default null,
  p_plan text default null,
  p_status text default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  school_id uuid,
  student_count bigint,
  teacher_count bigint,
  storage_bytes bigint,
  last_activity_at timestamptz,
  total_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  with filtered as (
    select s.id, s.name
    from public.schools s
    left join public.subscriptions sub on sub.school_id = s.id
    left join public.billing_plans bp on bp.id = sub.plan_id
    where (p_search is null or s.name ilike '%' || p_search || '%' or s.slug ilike '%' || p_search || '%')
      and (p_plan is null or bp.code = p_plan)
      and (p_status is null or sub.status::text = p_status)
  ),
  counted as (
    select count(*) as n from filtered
  )
  select
    f.id as school_id,
    (select count(*) from public.students st where st.school_id = f.id) as student_count,
    (select count(*) from public.profiles pr where pr.school_id = f.id
       and pr.role in ('school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'teacher', 'class_teacher')) as teacher_count,
    coalesce((
      select sum((o.metadata->>'size')::bigint)
      from storage.objects o
      where (storage.foldername(o.name))[1] = f.id::text
    ), 0)::bigint as storage_bytes,
    (
      select max(u.last_sign_in_at)
      from public.profiles pr
      join auth.users u on u.id = pr.id
      where pr.school_id = f.id
    ) as last_activity_at,
    (select n from counted) as total_count
  from filtered f
  order by f.name
  limit p_limit offset p_offset;
end;
$$;
