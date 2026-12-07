-- Gaffer: Grading scales.
-- Two independently editable scales per school (KG & Primary, JHS), each a
-- sorted band list of {min, max, grade, remark}. Report cards look up the
-- right scale via public.class_stage() (0030) once a class level is known.
-- Auto-seeded with the standard 9-band GES SBA table on school creation so
-- report cards never break for lack of a scale.

create table public.grading_scales (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  scale_type text not null check (scale_type in ('kg_primary', 'jhs')),
  bands jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, scale_type)
);

create index grading_scales_school_id_idx on public.grading_scales (school_id);

create trigger grading_scales_set_updated_at
  before update on public.grading_scales
  for each row execute function public.set_updated_at();

alter table public.grading_scales enable row level security;

create policy grading_scales_select on public.grading_scales
  for select using (school_id = public.current_school_id());

create policy grading_scales_manage on public.grading_scales
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator'])
  );

create or replace function public.seed_default_grading_scales()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_bands jsonb := '[
    {"min": 80, "max": 100, "grade": "1", "remark": "Highest"},
    {"min": 70, "max": 79, "grade": "2", "remark": "Higher"},
    {"min": 60, "max": 69, "grade": "3", "remark": "High Average"},
    {"min": 50, "max": 59, "grade": "4", "remark": "Average"},
    {"min": 40, "max": 49, "grade": "5", "remark": "Low Average"},
    {"min": 35, "max": 39, "grade": "6", "remark": "Low"},
    {"min": 30, "max": 34, "grade": "7", "remark": "Lower"},
    {"min": 20, "max": 29, "grade": "8", "remark": "Lowest"},
    {"min": 0, "max": 19, "grade": "9", "remark": "Fail"}
  ]'::jsonb;
begin
  insert into public.grading_scales (school_id, scale_type, bands)
  values
    (new.id, 'kg_primary', default_bands),
    (new.id, 'jhs', default_bands)
  on conflict (school_id, scale_type) do nothing;
  return new;
end;
$$;

create trigger schools_seed_grading_scales
  after insert on public.schools
  for each row execute function public.seed_default_grading_scales();
