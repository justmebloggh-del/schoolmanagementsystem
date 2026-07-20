-- Gaffer: portal file attachments + school branding.
--
-- Two buckets:
--   school-files  (private) — assignment resources, report attachments,
--                  exam docs, class materials. Path: <school_id>/<uuid>.<ext>
--                  Read: any school member. Write: academic staff.
--   branding      (public)  — school logos. Public read so <img> tags work
--                  everywhere without signing; write: admin tiers only.

alter table public.assignments add column attachment_path text;
alter table public.staff_reports add column attachment_path text;
alter table public.exams add column attachment_path text;

-- Learning materials / lesson notes shared with a class (null class = whole school).
create table public.class_materials (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  file_path text not null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index class_materials_school_id_idx on public.class_materials (school_id);
create index class_materials_class_id_idx on public.class_materials (class_id);

create trigger class_materials_set_updated_at
  before update on public.class_materials
  for each row execute function public.set_updated_at();

alter table public.class_materials enable row level security;

create policy class_materials_select on public.class_materials
  for select using (
    school_id = public.current_school_id()
    and (
      public.is_staff_member()
      or class_id is null
      or class_id = public.current_student_class_id()
    )
  );

create policy class_materials_manage on public.class_materials
  for all using (
    school_id = public.current_school_id() and public.is_academic_staff()
  )
  with check (
    school_id = public.current_school_id() and public.is_academic_staff()
  );

-- Branding changes were school_owner-only; open to admin tiers.
drop policy schools_update on public.schools;
create policy schools_update on public.schools
  for update using (
    public.is_super_admin()
    or (
      id = public.current_school_id()
      and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
    )
  );

insert into storage.buckets (id, name, public, file_size_limit)
values ('school-files', 'school-files', false, 20971520)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit)
values ('branding', 'branding', true, 2097152)
on conflict (id) do nothing;

create policy school_files_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'school-files'
    and (storage.foldername(name))[1] = public.current_school_id()::text
  );

create policy school_files_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'school-files'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.is_academic_staff()
  );

create policy school_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'school-files'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.is_academic_staff()
  );

create policy branding_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create policy branding_update_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = public.current_school_id()::text
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );
