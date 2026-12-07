-- Gaffer: Signatures for report cards.
-- Any staff member can have a scanned signature (shown on report cards for
-- the class teacher); schools separately keep one signature per head of
-- section. Mirrors the `branding` bucket (0025_files_branding.sql) — public
-- read so <img> tags work without signing, admin/self-gated writes.
-- Path convention has no file extension (contentType is set at upload
-- time) so RLS can match the exact staff/section slot without parsing
-- extensions: <school_id>/staff/<profile_id>, <school_id>/heads/kg_primary,
-- <school_id>/heads/jhs.

alter table public.profiles add column signature_url text;
alter table public.schools
  add column head_kg_primary_signature_url text,
  add column head_jhs_signature_url text;

insert into storage.buckets (id, name, public, file_size_limit)
values ('signatures', 'signatures', true, 1048576)
on conflict (id) do nothing;

create policy signatures_self_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and (storage.foldername(name))[2] = 'staff'
    and storage.filename(name) = auth.uid()::text
  );

create policy signatures_self_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and (storage.foldername(name))[2] = 'staff'
    and storage.filename(name) = auth.uid()::text
  );

create policy signatures_self_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and (storage.foldername(name))[2] = 'staff'
    and storage.filename(name) = auth.uid()::text
  );

create policy signatures_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create policy signatures_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create policy signatures_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
