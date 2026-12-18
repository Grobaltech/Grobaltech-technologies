-- The original rollout incorrectly inferred academic-year status from term status.
-- Term status represents student term operations and is not an academic-year opening signal.
-- No trustworthy academic-year status existed before this feature, so require each
-- school to explicitly open its academic year through School Operations.
update public.academic_years
set status = 'closed',
    opened_at = null,
    closed_at = null,
    opened_by = null,
    closed_by = null;
