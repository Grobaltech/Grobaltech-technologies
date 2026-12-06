-- Include both creation and amendment events in the hospital HR audit trail.
do $$ declare t text; begin
 foreach t in array array['hospital_employee_profiles','hospital_employee_credentials','hospital_employee_contracts','hospital_leave_requests','hospital_attendance_records','hospital_shift_assignments'] loop
  execute format('drop trigger if exists %I on public.%I',t||'_audit',t);
  execute format('create trigger %I after insert or update on public.%I for each row execute function private.capture_hospital_audit()',t||'_audit',t);
 end loop;
end $$;