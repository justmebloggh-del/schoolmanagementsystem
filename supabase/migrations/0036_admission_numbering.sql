-- Gaffer: Configurable admission-number prefix, used to suggest (not
-- enforce) the next student code when admitting a pupil.

alter table public.schools add column admission_number_prefix text not null default 'STU-';
