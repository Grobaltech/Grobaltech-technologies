-- Add missing indexes for foreign-key lookup columns in Business Suite tables.
-- Existing primary/unique/composite indexes are reused when they already cover the FK prefix.
begin;
do $$
declare r record; v_cols text; v_index_name text;
begin
 for r in
   select c.conrelid, c.conname, c.conkey, t.relname as table_name
   from pg_constraint c
   join pg_class t on t.oid=c.conrelid
   join pg_namespace n on n.oid=t.relnamespace
   where n.nspname='public'
     and t.relname like 'business_suite_%'
     and c.contype='f'
 loop
   if not exists (
     select 1
     from pg_index i
     where i.indrelid=r.conrelid
       and i.indisvalid and i.indisready
       and i.indnkeyatts >= cardinality(r.conkey)
       and (
         select array_agg(k.attnum order by k.ord)
         from unnest(i.indkey::smallint[]) with ordinality as k(attnum,ord)
         where k.ord <= cardinality(r.conkey)
       ) = r.conkey
   ) then
     select string_agg(format('%I',a.attname),',' order by fk.ord)
       into v_cols
     from unnest(r.conkey) with ordinality as fk(attnum,ord)
     join pg_attribute a on a.attrelid=r.conrelid and a.attnum=fk.attnum;
     v_index_name := 'bs_fki_' || substr(md5(r.conrelid::text || ':' || r.conname),1,20);
     execute format('create index if not exists %I on %s (%s)',v_index_name,r.conrelid::regclass,v_cols);
   end if;
 end loop;
end $$;
commit;
