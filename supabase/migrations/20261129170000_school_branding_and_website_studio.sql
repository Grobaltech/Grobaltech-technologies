create table if not exists public.school_branding (
  school_id uuid primary key references public.schools(id) on delete cascade,
  logo_url text,
  primary_color text not null default '#3157D5' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#13213C' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#F4B740' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  font_family text not null default 'Plus Jakarta Sans',
  corner_style text not null default 'rounded' check (corner_style in ('rounded','soft','square')),
  updated_at timestamptz not null default now()
);
create table if not exists public.school_website_pages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null,
  slug text not null,
  page_content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (school_id, slug),
  unique (id, school_id),
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
create index if not exists school_website_pages_school_status_idx on public.school_website_pages (school_id, status, sort_order);
alter table public.school_branding enable row level security;
alter table public.school_website_pages enable row level security;
drop policy if exists "school members read branding" on public.school_branding;
create policy "school members read branding" on public.school_branding for select to authenticated using (school_id in (select private.my_school_ids()) or private.is_platform_admin());
drop policy if exists "school admins insert branding" on public.school_branding;
create policy "school admins insert branding" on public.school_branding for insert to authenticated with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
drop policy if exists "school admins update branding" on public.school_branding;
create policy "school admins update branding" on public.school_branding for update to authenticated using (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
drop policy if exists "members read website pages" on public.school_website_pages;
create policy "members read website pages" on public.school_website_pages for select to authenticated using (school_id in (select private.my_school_ids()) or private.is_platform_admin());
drop policy if exists "public read published website pages" on public.school_website_pages;
create policy "public read published website pages" on public.school_website_pages for select to anon, authenticated using (status = 'published');
drop policy if exists "school admins insert website pages" on public.school_website_pages;
create policy "school admins insert website pages" on public.school_website_pages for insert to authenticated with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
drop policy if exists "school admins update website pages" on public.school_website_pages;
create policy "school admins update website pages" on public.school_website_pages for update to authenticated using (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
drop policy if exists "school admins delete website pages" on public.school_website_pages;
create policy "school admins delete website pages" on public.school_website_pages for delete to authenticated using (private.has_school_role(school_id, array['owner','admin']::public.member_role[]) or private.is_platform_admin());
grant select, insert, update on public.school_branding to authenticated;
grant select, insert, update, delete on public.school_website_pages to authenticated;
grant select on public.school_website_pages to anon;
create or replace function public.touch_school_website_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  if new.status = 'published' and old.status is distinct from 'published' then new.published_at = now(); end if;
  return new;
end;
$$;
revoke all on function public.touch_school_website_updated_at() from public, anon, authenticated;
drop trigger if exists school_website_pages_touch_updated_at on public.school_website_pages;
create trigger school_website_pages_touch_updated_at before update on public.school_website_pages for each row execute function public.touch_school_website_updated_at();
