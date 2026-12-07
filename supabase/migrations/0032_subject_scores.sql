-- Gaffer: GES SBA scoring.
-- Replaces the ad-hoc multi-exam-type scoring model (quiz/test/midterm/final,
-- one score per exam) with the Ghana Education Service School-Based
-- Assessment shape: per student+subject+term, four class-work scores
-- (summed out of 60, scaled to 50%) plus one end-of-term exam score (out of
-- 100, scaled to 50%). No real tenant data exists yet, so this is a clean
-- break rather than a data migration.
--
-- `exams` is kept but demoted to a schedule/attachment-only record (used by
-- "upcoming exams" widgets) — it no longer holds scores or a type/term text.

alter table public.exams drop constraint if exists exams_exam_type_check;
alter table public.exams drop column if exists exam_type;
alter table public.exams drop column if exists term;
alter table public.exams add column term_id uuid references public.terms (id) on delete cascade;

drop policy if exists exam_results_select on public.exam_results;
drop policy if exists exam_results_manage on public.exam_results;
drop table if exists public.exam_results;

create table public.subject_scores (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  class_score_1 numeric(6, 2) check (class_score_1 is null or class_score_1 >= 0),
  class_score_2 numeric(6, 2) check (class_score_2 is null or class_score_2 >= 0),
  class_score_3 numeric(6, 2) check (class_score_3 is null or class_score_3 >= 0),
  class_score_4 numeric(6, 2) check (class_score_4 is null or class_score_4 >= 0),
  exam_score numeric(6, 2) check (exam_score is null or (exam_score >= 0 and exam_score <= 100)),
  -- Computed by the trigger below on every write; never set directly.
  class_total numeric(6, 2) not null default 0,
  class_total_flagged boolean not null default false,
  class_score_scaled numeric(6, 2) not null default 0,
  exam_score_scaled numeric(6, 2) not null default 0,
  final_score numeric(6, 2) not null default 0,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (term_id, student_id, subject_id)
);

create index subject_scores_school_id_idx on public.subject_scores (school_id);
create index subject_scores_class_term_idx on public.subject_scores (class_id, term_id);
create index subject_scores_student_idx on public.subject_scores (student_id);

-- Single source of truth for the SBA math: 4 class-work scores summed (out
-- of 60, flagged if a teacher enters more) and scaled to 50%; exam score
-- scaled to 50%; final is out of 100.
create or replace function public.compute_subject_score_totals()
returns trigger
language plpgsql
as $$
declare
  raw_total numeric;
begin
  raw_total := coalesce(new.class_score_1, 0) + coalesce(new.class_score_2, 0)
             + coalesce(new.class_score_3, 0) + coalesce(new.class_score_4, 0);
  new.class_total := raw_total;
  new.class_total_flagged := raw_total > 60;
  new.class_score_scaled := round(least(raw_total, 60) / 60 * 50, 2);
  new.exam_score_scaled := round(coalesce(new.exam_score, 0) / 100 * 50, 2);
  new.final_score := round(new.class_score_scaled + new.exam_score_scaled, 2);
  return new;
end;
$$;

create trigger subject_scores_compute_totals
  before insert or update on public.subject_scores
  for each row execute function public.compute_subject_score_totals();

create trigger subject_scores_set_updated_at
  before update on public.subject_scores
  for each row execute function public.set_updated_at();

alter table public.subject_scores enable row level security;

create policy subject_scores_select on public.subject_scores
  for select using (school_id = public.current_school_id());

create policy subject_scores_manage on public.subject_scores
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());

-- Free-text commentary for the terminal report card: conduct, class
-- teacher's remark, head's remark. One row per student per term.
create table public.report_card_remarks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  term_id uuid not null references public.terms (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  conduct text,
  class_teacher_remark text,
  head_remark text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (term_id, student_id)
);

create index report_card_remarks_school_id_idx on public.report_card_remarks (school_id);

create trigger report_card_remarks_set_updated_at
  before update on public.report_card_remarks
  for each row execute function public.set_updated_at();

alter table public.report_card_remarks enable row level security;

create policy report_card_remarks_select on public.report_card_remarks
  for select using (school_id = public.current_school_id());

create policy report_card_remarks_manage on public.report_card_remarks
  for all using (school_id = public.current_school_id() and public.is_academic_staff())
  with check (school_id = public.current_school_id() and public.is_academic_staff());
