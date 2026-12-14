update public.lending_public_sites s
set slug = i.slug,
    updated_at = now()
from public.lending_institutions i
where i.id = s.institution_id
  and i.slug is not null
  and i.slug <> ''
  and s.slug is distinct from i.slug;
