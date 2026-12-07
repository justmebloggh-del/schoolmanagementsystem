-- Gaffer: authentication security hardening — MFA session support,
-- brute-force lockout, and an auth-specific audit trail.
--
-- Design notes:
-- * Supabase Auth already writes its own audit log (auth.audit_log_entries)
--   for login/logout/signup/user_modified — confirmed by querying it
--   directly. It does NOT log failed password attempts at all (confirmed
--   by triggering one and finding no new row). Since failed-login tracking
--   is required for both lockout and the audit log, and reconciling two
--   differently-shaped sources is more complex than it's worth, this app
--   writes its own auth_events row for every event (including login/
--   logout) rather than splitting the source of truth.
-- * auth.sessions/auth.mfa_factors live in the `auth` schema, not exposed
--   to PostgREST — same reason super_admin_school_metrics() exists in
--   0039: wrap the read in a security-definer function.
-- * mfa_backup_codes has RLS enabled but zero policies — a hash must never
--   be selectable directly by any client, even its own owner. Only
--   security-definer functions and service-role server actions touch it,
--   mirroring coupons' "no select policy, enumerable only via a function"
--   pattern from 0026.

create table public.auth_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  school_id uuid references public.schools (id) on delete cascade,
  email text,
  event_type text not null,
  ip inet,
  user_agent text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index auth_events_email_type_created_idx on public.auth_events (email, event_type, created_at);
create index auth_events_school_id_created_idx on public.auth_events (school_id, created_at);
create index auth_events_profile_id_created_idx on public.auth_events (profile_id, created_at);

alter table public.auth_events enable row level security;

create policy auth_events_select on public.auth_events
  for select using (
    public.is_super_admin()
    or (
      school_id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'accountant'])
    )
    or profile_id = auth.uid()
  );

create table public.mfa_backup_codes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index mfa_backup_codes_profile_id_idx on public.mfa_backup_codes (profile_id);

alter table public.mfa_backup_codes enable row level security;
-- Deliberately no policies — see design notes above.

create or replace function public.list_my_sessions()
returns table (
  id uuid,
  created_at timestamptz,
  updated_at timestamptz,
  user_agent text,
  ip text,
  not_after timestamptz,
  aal text
)
language sql
security definer
set search_path = public
stable
as $$
  select s.id, s.created_at, s.updated_at, s.user_agent, s.ip::text, s.not_after, s.aal::text
  from auth.sessions s
  where s.user_id = auth.uid()
  order by s.created_at desc;
$$;

create or replace function public.revoke_my_session(p_session_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from auth.sessions where id = p_session_id and user_id = auth.uid();
$$;

create or replace function public.my_backup_codes_remaining()
returns bigint
language sql
security definer
set search_path = public
stable
as $$
  select count(*) from public.mfa_backup_codes
  where profile_id = auth.uid() and used_at is null;
$$;
