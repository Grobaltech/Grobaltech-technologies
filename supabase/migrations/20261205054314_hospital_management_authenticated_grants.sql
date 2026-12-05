-- Explicit Data API grants; RLS policies remain the row-level authorization boundary.
grant select on public.hospitals to authenticated;
grant select on public.hospital_memberships to authenticated;
grant select, insert, update, delete on public.hospital_departments to authenticated;
grant select, insert, update on public.hospital_patients to authenticated;
grant select, insert, update on public.hospital_appointments to authenticated;
grant select, insert, update on public.hospital_encounters to authenticated;
grant select on public.hospital_audit_logs to authenticated;
grant select, insert on public.hospital_applications to authenticated;
