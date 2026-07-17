-- Gaffer: align trial length with the public marketing site (7 days, not 14).
alter table public.schools alter column trial_ends_at set default (now() + interval '7 days');
