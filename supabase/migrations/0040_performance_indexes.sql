-- Gaffer: performance audit follow-up. Every other school_id-bearing table
-- already has a covering index (41 of 43, per audit) since every RLS
-- policy filters on school_id = current_school_id(). These two tables
-- (0033_term_attendance_totals.sql) only had indexes on (class_id, term_id)
-- combinations, not school_id itself.

create index student_term_attendance_school_id_idx
  on public.student_term_attendance (school_id);

create index term_attendance_totals_school_id_idx
  on public.term_attendance_totals (school_id);
