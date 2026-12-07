-- Gaffer: Pre-seed every new school with the 11 canonical GES class levels
-- and a representative GES subject catalog (tagged by stage), so schools
-- start from a working setup instead of an empty Classes/Subjects page.
-- Mirrors seed_default_grading_scales() in 0029_grading_scales.sql. Kept in
-- sync by hand with GHANA_DEFAULT_CLASSES/GHANA_DEFAULT_SUBJECTS in
-- src/lib/ghana.ts, same as that grading-scales precedent.
--
-- sort_order is seeded in steps of 10 so a two-stream school can insert
-- e.g. "Basic 5A"/"Basic 5B" at the same order number as the original.

create or replace function public.seed_default_classes_and_subjects()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.classes (school_id, name, level, sort_order) values
    (new.id, 'KG 1', 'KG 1', 10),
    (new.id, 'KG 2', 'KG 2', 20),
    (new.id, 'Basic 1', 'Basic 1', 30),
    (new.id, 'Basic 2', 'Basic 2', 40),
    (new.id, 'Basic 3', 'Basic 3', 50),
    (new.id, 'Basic 4', 'Basic 4', 60),
    (new.id, 'Basic 5', 'Basic 5', 70),
    (new.id, 'Basic 6', 'Basic 6', 80),
    (new.id, 'JHS 1', 'JHS 1', 90),
    (new.id, 'JHS 2', 'JHS 2', 100),
    (new.id, 'JHS 3', 'JHS 3', 110)
  on conflict (school_id, name) do nothing;

  insert into public.subjects (school_id, name, code, stages) values
    (new.id, 'Language & Literacy', 'LAL', array['kg']),
    (new.id, 'Numeracy', 'NUM', array['kg']),
    (new.id, 'Physical Development', 'PHD', array['kg']),
    (new.id, 'English Language', 'ENG', array['primary', 'jhs']),
    (new.id, 'Mathematics', 'MATH', array['primary', 'jhs']),
    (new.id, 'Religious & Moral Education', 'RME', array['primary', 'jhs']),
    (new.id, 'Ghanaian Language', 'GHL', array['primary', 'jhs']),
    (new.id, 'Creative Arts', 'CRA', array['kg', 'primary']),
    (new.id, 'Computing', 'COMP', array['primary', 'jhs']),
    (new.id, 'Science', 'SCI', array['primary']),
    (new.id, 'Our World Our People', 'OWOP', array['primary']),
    (new.id, 'Integrated Science', 'ISC', array['jhs']),
    (new.id, 'Social Studies', 'SOC', array['jhs']),
    (new.id, 'Career Technology', 'CTECH', array['jhs']),
    (new.id, 'French', 'FR', array['jhs'])
  on conflict (school_id, name) do nothing;

  return new;
end;
$$;

create trigger schools_seed_classes_subjects
  after insert on public.schools
  for each row execute function public.seed_default_classes_and_subjects();
