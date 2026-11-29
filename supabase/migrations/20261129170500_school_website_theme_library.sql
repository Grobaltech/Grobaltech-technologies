create table if not exists public.school_website_settings (
  school_id uuid primary key references public.schools(id) on delete cascade,
  theme_id text not null default 'nursery-playful',
  theme_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint school_website_settings_theme_id_check check (theme_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
alter table public.school_website_settings enable row level security;
drop policy if exists "school members read website settings" on public.school_website_settings;
create policy "school members read website settings" on public.school_website_settings
for select to authenticated
using (school_id in (select private.my_school_ids()) or private.is_platform_admin());
drop policy if exists "school admins insert website settings" on public.school_website_settings;
create policy "school admins insert website settings" on public.school_website_settings
for insert to authenticated
with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
drop policy if exists "school admins update website settings" on public.school_website_settings;
create policy "school admins update website settings" on public.school_website_settings
for update to authenticated
using (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin())
with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
grant select, insert, update on public.school_website_settings to authenticated;