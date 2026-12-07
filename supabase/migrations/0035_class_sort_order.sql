-- Gaffer: Manual class ordering.
-- Lets a school arrange classes (KG 1 -> JHS 3, streams grouped together)
-- instead of relying on alphabetical name sort. Two-stream schools give
-- both streams the same sort_order (e.g. "Basic 5A"/"Basic 5B" both at 50).

alter table public.classes add column sort_order int not null default 0;
