create or replace function private.validate_hospital_journal_integrity()
returns trigger language plpgsql security invoker set search_path='' as $$
declare
 v_journal_id uuid; v_entry public.hospital_journal_entries%rowtype; v_source public.hospital_journal_entries%rowtype;
 v_line_count bigint; v_debits numeric(16,2); v_credits numeric(16,2); v_has_mismatch boolean;
begin
 if tg_table_name='hospital_journal_entries' then v_journal_id:=new.id; else v_journal_id:=new.journal_entry_id; end if;
 select * into v_entry from public.hospital_journal_entries where id=v_journal_id and hospital_id=new.hospital_id;
 if not found then raise exception 'Journal header not found for journal line'; end if;
 if v_entry.posting_xid<>txid_current() then raise exception 'Posted journal entries are immutable; add a new journal or use the reversal workflow'; end if;
 if v_entry.created_by is distinct from auth.uid() or v_entry.posted_by is distinct from auth.uid() then raise exception 'Journal creator and poster must be the authenticated user'; end if;
 select count(*),coalesce(sum(debit),0),coalesce(sum(credit),0) into v_line_count,v_debits,v_credits
 from public.hospital_journal_lines where hospital_id=v_entry.hospital_id and journal_entry_id=v_journal_id;
 if v_line_count<2 or round(v_debits,2)<>round(v_credits,2) or v_debits<=0 then
  raise exception 'Journal % must contain at least two lines and balance debits % to credits %',v_entry.journal_number,v_debits,v_credits;
 end if;
 if v_entry.source_type='reversal' and v_entry.reversal_of is null then raise exception 'A reversal journal must reference the original journal';
 elsif v_entry.source_type<>'reversal' and v_entry.reversal_of is not null then raise exception 'Only reversal journals may reference an original journal'; end if;
 if v_entry.reversal_of is not null then
  select * into v_source from public.hospital_journal_entries where hospital_id=v_entry.hospital_id and id=v_entry.reversal_of and status='posted';
  if not found or v_source.source_type='reversal' then raise exception 'A reversal must refer to an original posted journal, not another reversal'; end if;
  with original_lines as (select account_id,sum(debit)::numeric(14,2) debit,sum(credit)::numeric(14,2) credit from public.hospital_journal_lines where hospital_id=v_entry.hospital_id and journal_entry_id=v_source.id group by account_id),
  reversal_lines as (select account_id,sum(debit)::numeric(14,2) debit,sum(credit)::numeric(14,2) credit from public.hospital_journal_lines where hospital_id=v_entry.hospital_id and journal_entry_id=v_entry.id group by account_id)
  select exists(select 1 from original_lines o full join reversal_lines r using(account_id) where coalesce(o.debit,0)<>coalesce(r.credit,0) or coalesce(o.credit,0)<>coalesce(r.debit,0)) into v_has_mismatch;
  if v_has_mismatch then raise exception 'Reversal journal lines must exactly reverse the original journal'; end if;
 end if;
 return null;
end $$;