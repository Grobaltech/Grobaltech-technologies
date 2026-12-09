-- Speed up term-scoped learner development observations without changing existing records.
create index if not exists student_competency_observations_school_date_idx
  on public.student_competency_observations (school_id, observed_on, student_id);
