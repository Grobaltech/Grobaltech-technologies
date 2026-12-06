-- Preserve the caller's workflow flag when payroll totals are recalculated.
create or replace function private.refresh_hospital_payroll_totals() returns trigger language plpgsql set search_path='' as $$
declare v_hospital uuid; v_run uuid; v_previous text;
begin
 v_hospital:=coalesce(new.hospital_id,old.hospital_id); v_run:=coalesce(new.payroll_run_id,old.payroll_run_id); v_previous:=current_setting('app.hospital_payroll_totals',true);
 perform set_config('app.hospital_payroll_totals','refresh',true);
 update public.hospital_payroll_runs r set total_gross=x.gross,total_deductions=x.deductions,total_net=x.net,updated_at=now()
 from (select coalesce(sum(gross_pay),0) gross,coalesce(sum(total_deductions),0) deductions,coalesce(sum(net_pay),0) net from public.hospital_payroll_items where hospital_id=v_hospital and payroll_run_id=v_run) x where r.hospital_id=v_hospital and r.id=v_run;
 perform set_config('app.hospital_payroll_totals',coalesce(v_previous,''),true); return coalesce(new,old);
end $$;
create or replace function public.hospital_transition_payroll_run(p_hospital_id uuid,p_run_id uuid,p_action text) returns void language plpgsql security invoker set search_path='' as $$
declare v_run public.hospital_payroll_runs%rowtype;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']) then raise exception 'Hospital HR manager access required'; end if;
 select * into v_run from public.hospital_payroll_runs where hospital_id=p_hospital_id and id=p_run_id for update; if not found then raise exception 'Payroll run not found'; end if;
 perform set_config('app.hospital_payroll_workflow','transition',true);
 if p_action='submit' and v_run.status='draft' then update public.hospital_payroll_runs set status='submitted' where hospital_id=p_hospital_id and id=p_run_id;
 elsif p_action='approve' and v_run.status='submitted' then update public.hospital_payroll_runs set status='approved',approved_by=auth.uid(),approved_at=now() where hospital_id=p_hospital_id and id=p_run_id;
 elsif p_action='close' and v_run.status='paid' then update public.hospital_payroll_runs set status='closed' where hospital_id=p_hospital_id and id=p_run_id;
 else raise exception 'Invalid payroll status transition'; end if;
end $$;