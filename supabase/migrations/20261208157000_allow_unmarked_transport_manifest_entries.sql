alter table public.school_transport_trip_entries drop constraint if exists school_transport_trip_entries_status_check;
alter table public.school_transport_trip_entries add constraint school_transport_trip_entries_status_check check(status in ('not_marked','picked_up','dropped_off','absent','not_expected'));
