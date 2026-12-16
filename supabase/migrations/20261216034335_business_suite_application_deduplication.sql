-- Prevent duplicate active Business Suite applications for the same account and business name.
-- Rejected applications may be resubmitted after the applicant addresses the review feedback.
begin;

create unique index if not exists grobaltech_business_suite_active_application_unique
  on public.grobaltech_applications (user_id, lower(application_name))
  where feature_key = 'business_suite'
    and status in ('pending', 'under_review', 'approved');

comment on index public.grobaltech_business_suite_active_application_unique is
  'One active Business Suite application per Grobaltech account and business name.';

commit;
