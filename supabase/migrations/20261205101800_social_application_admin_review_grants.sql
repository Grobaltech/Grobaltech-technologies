-- Platform administrators already have an RLS policy on social_applications.
-- These grants allow the authenticated role to reach the table; RLS still
-- restricts reads and updates to active platform administrators.
grant select, update on table public.social_applications to authenticated;
