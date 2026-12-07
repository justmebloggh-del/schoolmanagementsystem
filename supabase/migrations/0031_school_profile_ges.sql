-- Gaffer: School profile fields for GES report cards.
-- Ghanaian basic schools commonly have two heads of section: a Headteacher
-- over KG & Primary, and a Headmaster/Headmistress over JHS. Report cards
-- must show the right name/title/signature for the pupil's section.

alter table public.schools
  add column motto text,
  add column head_kg_primary_name text,
  add column head_kg_primary_title text not null default 'Headteacher',
  add column head_jhs_name text,
  add column head_jhs_title text not null default 'Headmaster';
