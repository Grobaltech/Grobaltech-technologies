create table public.hospital_service_queues (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 department_id uuid, name text not null check(length(trim(name)) between 2 and 100),
 code text not null check(code ~ '^[A-Z0-9_-]{1,12}$'), active boolean not null default true,
 created_at timestamptz not null default now(), created_by uuid default auth.uid(),
 unique(hospital_id,id), unique(hospital_id,code),
 foreign key(hospital_id,department_id) references public.hospital_departments(hospital_id,id)
);
create table public.hospital_queue_counters (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null, queue_id uuid not null,
 service_date date not null, last_number integer not null default 0 check(last_number>=0),
 unique(queue_id,service_date),
 foreign key(hospital_id,queue_id) references public.hospital_service_queues(hospital_id,id) on delete cascade
);
create table public.hospital_queue_tickets (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 queue_id uuid not null, patient_id uuid, appointment_id uuid, service_date date not null default current_date,
 sequence_number integer not null check(sequence_number>0), token text not null,
 priority text not null default 'routine' check(priority in ('routine','urgent','emergency')),
 status text not null default 'waiting' check(status in ('waiting','called','in_service','paused','completed','no_show','cancelled','transferred')),
 reason text, issued_at timestamptz not null default now(), called_at timestamptz, service_started_at timestamptz,
 completed_at timestamptz, created_by uuid not null default auth.uid(), called_by uuid, assigned_to uuid,
 updated_at timestamptz not null default now(), unique(hospital_id,id),
 unique(queue_id,service_date,sequence_number), unique(queue_id,service_date,token),
 foreign key(hospital_id,queue_id) references public.hospital_service_queues(hospital_id,id) on delete restrict,
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict
);
create table public.hospital_queue_events (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null, ticket_id uuid not null,
 event_type text not null check(event_type in ('issued','called','recalled','service_started','paused','resumed','completed','no_show','cancelled','transferred','priority_changed')),
 from_status text, to_status text, note text, actor_user_id uuid not null default auth.uid(), created_at timestamptz not null default now(),
 foreign key(hospital_id,ticket_id) references public.hospital_queue_tickets(hospital_id,id) on delete cascade
);
create index hospital_queue_tickets_board_idx on public.hospital_queue_tickets(hospital_id,queue_id,service_date,status,priority,issued_at);
create index hospital_queue_tickets_patient_idx on public.hospital_queue_tickets(hospital_id,patient_id,issued_at desc);
create index hospital_queue_events_ticket_idx on public.hospital_queue_events(hospital_id,ticket_id,created_at desc);
alter table public.hospital_service_queues enable row level security;
alter table public.hospital_queue_counters enable row level security;
alter table public.hospital_queue_tickets enable row level security;
alter table public.hospital_queue_events enable row level security;
grant select,insert,update on public.hospital_service_queues to authenticated;
grant select on public.hospital_queue_counters,public.hospital_queue_tickets,public.hospital_queue_events to authenticated;
revoke all on public.hospital_service_queues,public.hospital_queue_counters,public.hospital_queue_tickets,public.hospital_queue_events from anon;
create policy "hospital queue staff read queues" on public.hospital_service_queues for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create policy "hospital managers maintain queues" on public.hospital_service_queues for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "hospital queue staff read counters" on public.hospital_queue_counters for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create policy "hospital queue staff read tickets" on public.hospital_queue_tickets for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create policy "hospital queue staff read events" on public.hospital_queue_events for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create or replace function public.hospital_issue_queue_ticket(p_hospital_id uuid,p_queue_id uuid,p_patient_id uuid default null,p_appointment_id uuid default null,p_priority text default 'routine',p_reason text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_date date:=current_date; v_number integer; v_prefix text; v_ticket_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']) then raise exception 'Not authorised to issue queue tickets'; end if;
 if p_priority not in ('routine','urgent','emergency') then raise exception 'Invalid queue priority'; end if;
 select code into v_prefix from public.hospital_service_queues where id=p_queue_id and hospital_id=p_hospital_id and active for share;
 if v_prefix is null then raise exception 'Queue is unavailable'; end if;
 if p_patient_id is not null and not exists(select 1 from public.hospital_patients where id=p_patient_id and hospital_id=p_hospital_id and is_active) then raise exception 'Patient is not active in this hospital'; end if;
 if p_appointment_id is not null and not exists(select 1 from public.hospital_appointments where id=p_appointment_id and hospital_id=p_hospital_id) then raise exception 'Appointment does not belong to this hospital'; end if;
 insert into public.hospital_queue_counters(hospital_id,queue_id,service_date,last_number) values(p_hospital_id,p_queue_id,v_date,1)
 on conflict(queue_id,service_date) do update set last_number=public.hospital_queue_counters.last_number+1 returning last_number into v_number;
 v_ticket_id:=gen_random_uuid();
 insert into public.hospital_queue_tickets(id,hospital_id,queue_id,patient_id,appointment_id,service_date,sequence_number,token,priority,reason)
 values(v_ticket_id,p_hospital_id,p_queue_id,p_patient_id,p_appointment_id,v_date,v_number,v_prefix||'-'||lpad(v_number::text,3,'0'),p_priority,nullif(trim(p_reason),''));
 insert into public.hospital_queue_events(hospital_id,ticket_id,event_type,to_status,note) values(p_hospital_id,v_ticket_id,'issued','waiting',nullif(trim(p_reason),''));
 return v_ticket_id;
end $$;
create or replace function public.hospital_transition_queue_ticket(p_hospital_id uuid,p_ticket_id uuid,p_action text,p_note text default null,p_assigned_to uuid default null)
returns void language plpgsql security invoker set search_path='' as $$
declare v_ticket public.hospital_queue_tickets%rowtype; v_next text; v_event text;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']) then raise exception 'Not authorised to manage queue tickets'; end if;
 select * into v_ticket from public.hospital_queue_tickets where id=p_ticket_id and hospital_id=p_hospital_id for update;
 if not found then raise exception 'Queue ticket not found'; end if;
 case p_action
 when 'call' then if v_ticket.status not in ('waiting','called') then raise exception 'Only waiting tickets can be called'; end if; v_next:='called'; v_event:=case when v_ticket.status='called' then 'recalled' else 'called' end;
 when 'start' then if v_ticket.status not in ('called','waiting') then raise exception 'Ticket must be waiting or called to start service'; end if; v_next:='in_service'; v_event:='service_started';
 when 'pause' then if v_ticket.status<>'in_service' then raise exception 'Only active services can be paused'; end if; v_next:='paused'; v_event:='paused';
 when 'resume' then if v_ticket.status<>'paused' then raise exception 'Only paused services can resume'; end if; v_next:='in_service'; v_event:='resumed';
 when 'complete' then if v_ticket.status not in ('in_service','paused') then raise exception 'Ticket is not in service'; end if; v_next:='completed'; v_event:='completed';
 when 'no_show' then if v_ticket.status not in ('waiting','called') then raise exception 'Ticket cannot be marked no-show'; end if; v_next:='no_show'; v_event:='no_show';
 when 'cancel' then if v_ticket.status not in ('waiting','called') then raise exception 'Ticket cannot be cancelled'; end if; v_next:='cancelled'; v_event:='cancelled';
 else raise exception 'Unsupported queue action'; end case;
 update public.hospital_queue_tickets set status=v_next,called_at=case when p_action='call' then coalesce(called_at,now()) else called_at end,
 service_started_at=case when p_action='start' then coalesce(service_started_at,now()) else service_started_at end,
 completed_at=case when p_action='complete' then now() else completed_at end,
 called_by=case when p_action='call' then auth.uid() else called_by end,assigned_to=coalesce(p_assigned_to,assigned_to),updated_at=now()
 where id=p_ticket_id and hospital_id=p_hospital_id;
 insert into public.hospital_queue_events(hospital_id,ticket_id,event_type,from_status,to_status,note) values(p_hospital_id,p_ticket_id,v_event,v_ticket.status,v_next,nullif(trim(p_note),''));
end $$;
revoke all on function public.hospital_issue_queue_ticket(uuid,uuid,uuid,uuid,text,text) from public,anon;
revoke all on function public.hospital_transition_queue_ticket(uuid,uuid,text,text,uuid) from public,anon;
grant execute on function public.hospital_issue_queue_ticket(uuid,uuid,uuid,uuid,text,text) to authenticated;
grant execute on function public.hospital_transition_queue_ticket(uuid,uuid,text,text,uuid) to authenticated;