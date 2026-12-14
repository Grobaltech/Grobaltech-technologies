create or replace view public.lending_public_site_directory as
select
  s.slug,
  s.headline,
  s.tagline,
  s.about_text,
  s.show_loan_products,
  s.borrower_portal_enabled,
  i.id as institution_id,
  i.name as institution_name,
  i.country,
  i.district,
  i.physical_address,
  i.contact_email,
  i.contact_phone,
  b.logo_url,
  b.primary_color,
  b.secondary_color,
  b.accent_color,
  b.font_family,
  s.tenant_id
from public.lending_public_sites s
join public.lending_institutions i on i.id = s.institution_id
left join public.lending_branding b on b.institution_id = i.id
where s.website_status = 'published'
  and i.status = 'active';

grant select on public.lending_public_site_directory to anon, authenticated;
