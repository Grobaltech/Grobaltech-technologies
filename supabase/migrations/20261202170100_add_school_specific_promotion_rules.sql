alter table public.school_academic_settings
  add column if not exists promotion_rules jsonb not null default '{"minimum_average":50,"require_all_subjects":true}'::jsonb;
