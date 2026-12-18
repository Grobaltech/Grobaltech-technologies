-- Allow a parent or guardian to read promotion decisions only for linked learners.
-- The existing private.can_access_student predicate enforces the guardian-to-student link.
drop policy if exists "Parents read linked learner promotion decisions"
  on public.school_learner_promotion_decisions;

grant select on public.school_learner_promotion_decisions to authenticated;

create policy "Parents read linked learner promotion decisions"
  on public.school_learner_promotion_decisions
  for select to authenticated
  using (private.can_access_student(student_id));
