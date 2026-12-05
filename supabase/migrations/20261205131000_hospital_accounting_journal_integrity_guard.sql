-- Prevent journals from being posted or amended outside one balanced transaction.
alter table public.hospital_journal_entries add column posting_xid bigint not null default txid_current();

create or replace function private.validate_hospital_journal_integrity()
returns trigger language plpgsql security invoker set search_path='' as $$
declare
 v_journal_id uuid;
 v_entry public.hospital_journal_entries%rowtype;
 v_source public.hospital_journal_entries%rowtype;
 v_line_count bigint;
 v_debits numeric(16,2);
 v_credits numeric(16,2);
 v_has_mismatch boolean;
begin
 if tg_table_name='hospital_journal_entries' then v_journal_id:=new.id;
 else v_journal_id:=new.journal_entry_id; end if;
 select * into v_entry from public.hospital_journal_entries where id=v_journal_id and hospital_id=new.hospital_id;
 if not found then raise exception 'Journal header not found for journal line'; end if;
 if v_entry.posting_xid<>txid_current() then raise exception 'Posted journal entries are immutable; add a new journal or use the reversal workflow'; end if;
 if v_entry.created_by is distinct from auth.uid() or v_entry.posted_by is distinct from auth.uid() then
  raise exception 'Journal creator and poster must be the authenticated user';
 end if;
 select count(*),coalesce(sum(debit),0),coalesce(sum(credit),0)
 into v_line_count,v_debits,v_credits from public.hospital_journal_lines
 where hospital_id=v_entry.hospital_id and journal_entry_id=v_journal_id;
 if v_line_count<2 or round(v_debits,2)<>round(v_credits,2) or v_debits<=0 then
  raise exception 'Journal % must contain at least two lines and balance debits % to credits %',v_entry.journal_number,v_debits,v_credits;
 end if;
 if v_entry.source_type='reversal' and v_entry.reversal_of is null then raise exception 'A reversal journal must reference the original journal';
 elsif v_entry.source_type<>'reversal' and v_entry.reversal_of is not null then raise exception 'Only reversal journals may reference an original journal'; end if;
 if v_entry.reversal_of is not null then
  select * into v_source from public.hospital_journal_entries where hospital_id=v_entry.hospital_id and id=v_entry.reversal_of and status='posted';
  if not found or v_source.source_type='reversal' then raise exception 'A reversal must refer to an original posted journal, not another reversal'; end if;
  with original_lines as (
   select account_id,sum(debit)::numeric(14,2) as debit,sum(credit)::numeric(14,2) as credit
   from public.hospital_journal_lines where hospital_id=v_entry.hospital_id and journal_entry_id=v_source.id group by account_id
  ), reversal_lines as (
   select account_id,sum(debit)::numeric(14,2) as debit,sum(credit)::numeric(14,2) as credit
   from public.hospital_journal_lines where hospital_id=v_entry.hospital_id and journal_entry_id=v_entry.id group by account_id
  )
  select exists(select 1 from original_lines o full join reversal_lines r using(account_id)
   where coalesce(o.debit,0)<>coalesce(r.credit,0) or coalesce(o.credit,0)<>coalesce(r.debit,0)) into v_has_mismatch;
  if v_has_mismatch then raise exception 'Reversal journal lines must exactly reverse the original journal'; end if;
 end if;
 return null;
end $$;

drop trigger if exists hospital_journal_header_integrity on public.hospital_journal_entries;
create constraint trigger hospital_journal_header_integrity after insert on public.hospital_journal_entries
deferrable initially deferred for each row execute function private.validate_hospital_journal_integrity();
drop trigger if exists hospital_journal_line_integrity on public.hospital_journal_lines;
create constraint trigger hospital_journal_line_integrity after insert on public.hospital_journal_lines
deferrable initially deferred for each row execute function private.validate_hospital_journal_integrity();

create or replace function public.hospital_reverse_journal_entry(p_hospital_id uuid,p_entry_id uuid,p_reason text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_entry public.hospital_journal_entries%rowtype; v_reversal_id uuid; v_number text;
begin
 if coalesce(trim(p_reason),'')='' then raise exception 'A reason is required for journal reversal'; end if;
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','accountant']::text[]) then raise exception 'Not authorised to reverse journal entries'; end if;
 select * into v_entry from public.hospital_journal_entries where hospital_id=p_hospital_id and id=p_entry_id and status='posted' for update;
 if not found then raise exception 'Posted journal entry not found'; end if;
 if v_entry.source_type='reversal' then raise exception 'A reversal entry cannot itself be reversed'; end if;
 if exists(select 1 from public.hospital_journal_entries where hospital_id=p_hospital_id and reversal_of=p_entry_id) then raise exception 'This journal entry has already been reversed'; end if;
 v_number:='REV-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,5);
 insert into public.hospital_journal_entries(hospital_id,journal_number,entry_date,source_type,description,status,source_id,reversal_of,created_by,posted_by)
 values(p_hospital_id,v_number,current_date,'reversal','Reversal of '||v_entry.journal_number||': '||p_reason,'posted',v_entry.id,v_entry.id,auth.uid(),auth.uid())
 returning id into v_reversal_id;
 insert into public.hospital_journal_lines(hospital_id,journal_entry_id,account_id,line_number,description,debit,credit)
 select hospital_id,v_reversal_id,account_id,line_number,'Reversal: '||coalesce(description,''),credit,debit
 from public.hospital_journal_lines where hospital_id=p_hospital_id and journal_entry_id=p_entry_id;
 return v_reversal_id;
end $$;
revoke all on function public.hospital_reverse_journal_entry(uuid,uuid,text) from public,anon;
grant execute on function public.hospital_reverse_journal_entry(uuid,uuid,text) to authenticated;