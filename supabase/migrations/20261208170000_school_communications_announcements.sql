create table if not exists public.school_communication_announcements (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 title text not null check (length(btrim(title)) between 3 and 180),
 body text not null check (length(btrim(body)) between 1 and 20000),
 audience_type text not null default 'all' check (audience_type in ('all','staff','guardians','class')),
 class_id uuid,
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 status text not null default 'draft' check (status in ('draft','published','archived')),
 publish_at timestamptz,
 expires_at timestamptz,
 created_by uuid references auth.users(id) on delete set null,
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint school_communication_announcement_id_school_unique unique(id,school_id),
 constraint school_communication_class_target_check check ((audience_type='class' and class_id is not null) or (audience_type<>'class' and class_id is null)),
 constraint school_communication_class_school_fk foreign key (class_id,school_id) references public.classes(id,school_id) on delete cascade
);
create index if not exists school_communication_announcements_school_date_idx on public.school_communication_announcements(school_id,created_at desc);
create index if not exists school_communication_announcements_school_status_idx on public.school_communication_announcements(school_id,status,publish_at desc);
create table if not exists public.school_communication_announcement_reads (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null,
 announcement_id uuid not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 read_at timestamptz not null default now(),
 constraint school_communication_announcement_reads_unique unique(announcement_id,user_id),
 constraint school_communication_announcement_reads_school_fk foreign key (announcement_id,school_id) references public.school_communication_announcements(id,school_id) on delete cascade
);
create index if not exists school_communication_reads_school_user_idx on public.school_communication_announcement_reads(school_id,user_id);
alter table public.school_communication_announcements enable row level security;
alter table public.school_communication_announcement_reads enable row level security;
grant select,insert,update,delete on public.school_communication_announcements to authenticated;
grant select,insert on public.school_communication_announcement_reads to authenticated;
create policy "school members and linked guardians read relevant announcements" on public.school_communication_announcements for select to authenticated
 using (
  exists(select 1 from public.school_members sm where sm.school_id=school_communication_announcements.school_id and sm.user_id=(select auth.uid()) and sm.active)
  or exists(
   select 1 from public.student_guardians sg
   join public.guardians g on g.id=sg.guardian_id and g.school_id=sg.school_id
   join public.school_student_enrolments e on e.student_id=sg.student_id and e.school_id=sg.school_id
   where sg.school_id=school_communication_announcements.school_id
    and g.auth_user_id=(select auth.uid())
    and e.status='active'
    and (school_communication_announcements.audience_type in ('all','guardians')
      or (school_communication_announcements.audience_type='class' and e.class_id=school_communication_announcements.class_id))
  )
  or private.is_platform_admin()
 );
create policy "school leadership and secretariat create announcements" on public.school_communication_announcements for insert to authenticated
 with check (
  created_by=(select auth.uid()) and
  (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','secretary','assistant_secretary']::public.member_role[]) or private.is_platform_admin())
 );
create policy "school leadership and secretariat update announcements" on public.school_communication_announcements for update to authenticated
 using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','secretary','assistant_secretary']::public.member_role[]) or private.is_platform_admin())
 with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','secretary','assistant_secretary']::public.member_role[]) or private.is_platform_admin());
create policy "school leadership delete draft announcements" on public.school_communication_announcements for delete to authenticated
 using ((status='draft' and (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','secretary']::public.member_role[]) or private.is_platform_admin())));
create policy "members read own announcement receipts" on public.school_communication_announcement_reads for select to authenticated
 using (user_id=(select auth.uid()) and exists(select 1 from public.school_members sm where sm.school_id=school_communication_announcement_reads.school_id and sm.user_id=(select auth.uid()) and sm.active));
create policy "members create own announcement receipts" on public.school_communication_announcement_reads for insert to authenticated
 with check (user_id=(select auth.uid()) and exists(select 1 from public.school_members sm where sm.school_id=school_communication_announcement_reads.school_id and sm.user_id=(select auth.uid()) and sm.active));
