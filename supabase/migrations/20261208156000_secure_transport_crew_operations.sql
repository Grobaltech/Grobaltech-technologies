-- Keep academic references tenant-consistent.
alter table public.school_transport_learner_allocations
 drop constraint if exists school_transport_learner_allocations_academic_year_id_fkey,
 drop constraint if exists school_transport_learner_allocations_term_id_fkey;
alter table public.school_transport_learner_allocations
 add constraint school_transport_allocation_year_tenant_fk foreign key(academic_year_id,school_id)
 references public.academic_years(id,school_id) on delete restrict,
 add constraint school_transport_allocation_term_tenant_fk foreign key(term_id,school_id)
 references public.terms(id,school_id) on delete restrict;

-- A crew assignment must point to people appointed to the same school with the matching role.
create or replace function public.validate_school_transport_assignment()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
 if not exists(select 1 from public.school_members sm where sm.school_id=new.school_id and sm.user_id=new.driver_user_id and sm.active=true and sm.role::text='driver') then
  raise exception 'The selected driver must have an active Driver appointment in this school';
 end if;
 if new.attendant_user_id is not null and not exists(select 1 from public.school_members sm where sm.school_id=new.school_id and sm.user_id=new.attendant_user_id and sm.active=true and sm.role::text='transport_attendant') then
  raise exception 'The selected attendant must have an active Transport Attendant appointment in this school';
 end if;
 return new;
end;
$function$;
revoke all on function public.validate_school_transport_assignment() from public,anon,authenticated;
drop trigger if exists validate_school_transport_assignment on public.school_transport_assignments;
create trigger validate_school_transport_assignment before insert or update of school_id,driver_user_id,attendant_user_id on public.school_transport_assignments for each row execute function public.validate_school_transport_assignment();

-- Managers retain full control. Drivers and attendants can operate only trips assigned to them.
drop policy if exists "transport staff operate trips" on public.school_transport_trips;
create policy "transport managers manage trips" on public.school_transport_trips for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "assigned crew create trips" on public.school_transport_trips for insert to authenticated
 with check (exists(select 1 from public.school_transport_assignments a where a.school_id=school_transport_trips.school_id and a.id=school_transport_trips.assignment_id and a.active=true and (a.driver_user_id=(select auth.uid()) or a.attendant_user_id=(select auth.uid()))));
create policy "assigned crew update trips" on public.school_transport_trips for update to authenticated
 using (exists(select 1 from public.school_transport_assignments a where a.school_id=school_transport_trips.school_id and a.id=school_transport_trips.assignment_id and a.active=true and (a.driver_user_id=(select auth.uid()) or a.attendant_user_id=(select auth.uid()))))
 with check (exists(select 1 from public.school_transport_assignments a where a.school_id=school_transport_trips.school_id and a.id=school_transport_trips.assignment_id and a.active=true and (a.driver_user_id=(select auth.uid()) or a.attendant_user_id=(select auth.uid()))));

drop policy if exists "transport staff mark trip entries" on public.school_transport_trip_entries;
create policy "transport managers manage trip entries" on public.school_transport_trip_entries for all to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "assigned crew mark trip entries" on public.school_transport_trip_entries for all to authenticated
 using (exists(select 1 from public.school_transport_trips t join public.school_transport_assignments a on a.school_id=t.school_id and a.id=t.assignment_id where t.school_id=school_transport_trip_entries.school_id and t.id=school_transport_trip_entries.trip_id and a.active=true and (a.driver_user_id=(select auth.uid()) or a.attendant_user_id=(select auth.uid()))))
 with check (exists(select 1 from public.school_transport_trips t join public.school_transport_assignments a on a.school_id=t.school_id and a.id=t.assignment_id where t.school_id=school_transport_trip_entries.school_id and t.id=school_transport_trip_entries.trip_id and a.active=true and (a.driver_user_id=(select auth.uid()) or a.attendant_user_id=(select auth.uid()))));

drop policy if exists "transport staff create inspections" on public.school_transport_inspections;
create policy "transport managers create inspections" on public.school_transport_inspections for insert to authenticated
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','transport_manager']::public.member_role[]) or private.is_platform_admin());
create policy "assigned drivers create inspections" on public.school_transport_inspections for insert to authenticated
 with check (exists(select 1 from public.school_transport_assignments a where a.school_id=school_transport_inspections.school_id and a.vehicle_id=school_transport_inspections.vehicle_id and a.active=true and a.driver_user_id=(select auth.uid())));
