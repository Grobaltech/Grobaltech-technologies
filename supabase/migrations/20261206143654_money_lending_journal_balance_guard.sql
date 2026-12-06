create or replace function public.lending_assert_journal_balanced()
returns trigger language plpgsql security invoker set search_path='' as $$
declare v_journal_id uuid; v_status text; v_count integer; v_debit numeric(18,2); v_credit numeric(18,2);
begin
 if tg_table_name='lending_journals' then v_journal_id:=new.id;
 elsif tg_op='DELETE' then v_journal_id:=old.journal_id;
 else v_journal_id:=new.journal_id; end if;
 select j.status into v_status from public.lending_journals j where j.id=v_journal_id;
 if not found or v_status='void' then return null; end if;
 select count(*),coalesce(sum(l.debit),0),coalesce(sum(l.credit),0) into v_count,v_debit,v_credit from public.lending_journal_lines l where l.journal_id=v_journal_id;
 if v_count<2 or v_debit<=0 or v_debit<>v_credit then raise exception 'Posted journal must have at least two lines and equal debit and credit totals'; end if;
 if exists(select 1 from public.lending_journal_lines l join public.lending_journals j on j.id=l.journal_id join public.lending_accounts a on a.id=l.account_id where l.journal_id=v_journal_id and a.currency_code is not null and a.currency_code<>j.currency_code) then raise exception 'Journal line account currency must match journal currency'; end if;
 return null;
end; $$;
drop trigger if exists lending_journal_balance_on_header on public.lending_journals;
create constraint trigger lending_journal_balance_on_header after insert or update on public.lending_journals deferrable initially deferred for each row execute function public.lending_assert_journal_balanced();
drop trigger if exists lending_journal_balance_on_line on public.lending_journal_lines;
create constraint trigger lending_journal_balance_on_line after insert or update or delete on public.lending_journal_lines deferrable initially deferred for each row execute function public.lending_assert_journal_balanced();
