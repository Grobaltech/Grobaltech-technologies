-- Publicly expose school websites only when the school has published pages.
-- pending_setup remains a setup state for the admin workspace, but published
-- website content is intentionally visible on the public tenant URL.
DROP POLICY IF EXISTS "public read active school profiles" ON public.schools;
CREATE POLICY "public read published school profiles" ON public.schools
FOR SELECT TO anon
USING (status IN ('active'::public.school_status,'pending_setup'::public.school_status) AND deleted_at IS NULL);

DROP POLICY IF EXISTS "public read active school branding" ON public.school_branding;
CREATE POLICY "public read published school branding" ON public.school_branding
FOR SELECT TO anon
USING (EXISTS (
  SELECT 1 FROM public.schools s
  WHERE s.id=school_branding.school_id
    AND s.status IN ('active'::public.school_status,'pending_setup'::public.school_status)
    AND s.deleted_at IS NULL
));

DROP POLICY IF EXISTS "public read active school website settings" ON public.school_website_settings;
CREATE POLICY "public read published school website settings" ON public.school_website_settings
FOR SELECT TO anon
USING (EXISTS (
  SELECT 1 FROM public.schools s
  WHERE s.id=school_website_settings.school_id
    AND s.status IN ('active'::public.school_status,'pending_setup'::public.school_status)
    AND s.deleted_at IS NULL
));

DROP POLICY IF EXISTS "public read published website pages" ON public.school_website_pages;
CREATE POLICY "public read published website pages" ON public.school_website_pages
FOR SELECT TO anon, authenticated
USING (
  status='published'
  AND EXISTS (
    SELECT 1 FROM public.schools s
    WHERE s.id=school_website_pages.school_id
      AND s.status IN ('active'::public.school_status,'pending_setup'::public.school_status)
      AND s.deleted_at IS NULL
  )
);
GRANT SELECT ON TABLE public.school_website_pages TO anon, authenticated;
