-- Gaffer: capture "Book a Demo" submissions from the public marketing site.
-- Anonymous visitors may insert a request but can never read them back —
-- only staff querying via the dashboard (a future admin view) or the
-- Supabase dashboard directly can see submissions.
create table public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  school_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  message text,
  created_at timestamptz not null default now()
);

alter table public.demo_requests enable row level security;

grant insert on public.demo_requests to anon, authenticated;

create policy demo_requests_insert on public.demo_requests
  for insert
  to anon, authenticated
  with check (true);
