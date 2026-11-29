-- Public school website publication snapshots. Draft page_content remains separate from published_content.
alter table public.school_website_pages
  add column if not exists published_title text,
  add column if not exists published_slug text,
  add column if not exists published_content jsonb;

update public.school_website_pages
set published_title=coalesce(published_title,title),
    published_slug=coalesce(published_slug,slug),
    published_content=coalesce(published_content,page_content)
where status='published';

drop policy if exists "public read published website pages" on public.school_website_pages;
create policy "public read published website pages" on public.school_website_pages
for select to anon, authenticated
using (status='published' and exists (
  select 1 from public.schools s
  where s.id=school_website_pages.school_id and s.status='active' and s.deleted_at is null
));

drop policy if exists "public read active school profiles" on public.schools;
create policy "public read active school profiles" on public.schools
for select to anon using (status='active' and deleted_at is null);

drop policy if exists "public read active school branding" on public.school_branding;
create policy "public read active school branding" on public.school_branding
for select to anon using (exists (
  select 1 from public.schools s
  where s.id=school_branding.school_id and s.status='active' and s.deleted_at is null
));

drop policy if exists "public read active school website settings" on public.school_website_settings;
create policy "public read active school website settings" on public.school_website_settings
for select to anon using (exists (
  select 1 from public.schools s
  where s.id=school_website_settings.school_id and s.status='active' and s.deleted_at is null
));

grant select on public.schools, public.school_branding, public.school_website_settings to anon;

-- Visitors can read only the published snapshot, never the draft editor payload.
revoke select on table public.school_website_pages from anon;
grant select (id, school_id, published_title, published_slug, published_content, sort_order)
on table public.school_website_pages to anon;
