do $$ begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='hospital_queue_tickets') then
  alter publication supabase_realtime add table public.hospital_queue_tickets;
 end if;
end $$;