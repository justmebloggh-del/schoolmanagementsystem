-- Gaffer: Canonical Ghanaian class levels & subject stage tagging.
-- Constrains classes.level to the 11 GES levels and adds a helper to map a
-- level to its stage (kg/primary/jhs), used by grading-scale lookup and
-- report-card head-of-school selection. Subjects gain a `stages` tag so a
-- school's catalog can be filtered/seeded per stage.

alter table public.classes add constraint classes_level_check check (
  level is null or level in (
    'KG 1', 'KG 2',
    'Basic 1', 'Basic 2', 'Basic 3', 'Basic 4', 'Basic 5', 'Basic 6',
    'JHS 1', 'JHS 2', 'JHS 3'
  )
);

create or replace function public.class_stage(p_level text)
returns text
language sql
immutable
as $$
  select case
    when p_level in ('KG 1', 'KG 2') then 'kg'
    when p_level in ('Basic 1', 'Basic 2', 'Basic 3', 'Basic 4', 'Basic 5', 'Basic 6') then 'primary'
    when p_level in ('JHS 1', 'JHS 2', 'JHS 3') then 'jhs'
    else null
  end;
$$;

alter table public.subjects add column stages text[] not null default '{}';
alter table public.subjects add constraint subjects_stages_check
  check (stages <@ array['kg', 'primary', 'jhs']::text[]);
