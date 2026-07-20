-- Gaffer: Library soft books (e-books).
-- PDFs live in the private 'library-ebooks' storage bucket under
-- <school_id>/<uuid>.pdf; this table is the catalog. Uploads go straight
-- from the browser to storage (server actions cap request bodies), so the
-- storage policies below are the real gate: any school member can read
-- their school's folder, only library staff can write to it.

create table public.library_ebooks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  title text not null,
  author text,
  file_path text not null,
  file_size bigint,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index library_ebooks_school_id_idx on public.library_ebooks (school_id);

create trigger library_ebooks_set_updated_at
  before update on public.library_ebooks
  for each row execute function public.set_updated_at();

alter table public.library_ebooks enable row level security;

create policy library_ebooks_select on public.library_ebooks
  for select using (school_id = public.current_school_id());

create policy library_ebooks_manage on public.library_ebooks
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('library-ebooks', 'library-ebooks', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

create policy library_ebooks_storage_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'library-ebooks'
    and (storage.foldername(name))[1] = public.current_school_id()::text
  );

create policy library_ebooks_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'library-ebooks'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  );

create policy library_ebooks_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'library-ebooks'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  );
