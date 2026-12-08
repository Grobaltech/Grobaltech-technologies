INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('school-emblems','school-emblems',true,5242880,ARRAY['image/png','image/jpeg','image/webp','image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public=true,
  file_size_limit=5242880,
  allowed_mime_types=ARRAY['image/png','image/jpeg','image/webp','image/svg+xml'];

DROP POLICY IF EXISTS "Public can view school emblems" ON storage.objects;
CREATE POLICY "Public can view school emblems" ON storage.objects
FOR SELECT TO public USING (bucket_id='school-emblems');

DROP POLICY IF EXISTS "School leaders upload school emblems" ON storage.objects;
CREATE POLICY "School leaders upload school emblems" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id='school-emblems'
  AND private.has_school_role(
    (storage.foldername(name))[1]::uuid,
    ARRAY['owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role]
  )
);

DROP POLICY IF EXISTS "School leaders update school emblems" ON storage.objects;
CREATE POLICY "School leaders update school emblems" ON storage.objects
FOR UPDATE TO authenticated USING (
  bucket_id='school-emblems'
  AND private.has_school_role(
    (storage.foldername(name))[1]::uuid,
    ARRAY['owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role]
  )
) WITH CHECK (
  bucket_id='school-emblems'
  AND private.has_school_role(
    (storage.foldername(name))[1]::uuid,
    ARRAY['owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role]
  )
);

DROP POLICY IF EXISTS "School leaders delete school emblems" ON storage.objects;
CREATE POLICY "School leaders delete school emblems" ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id='school-emblems'
  AND private.has_school_role(
    (storage.foldername(name))[1]::uuid,
    ARRAY['owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role]
  )
);
