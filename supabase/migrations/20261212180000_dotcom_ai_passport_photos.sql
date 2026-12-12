-- AI placeholder portrait support for the two approved Dotcom tenants only.
-- Portraits are stored once per stable students.id and reused across all enrolments.

alter table public.students
  add column if not exists passport_photo_source text;

alter table public.students
  drop constraint if exists students_passport_photo_source_check;

alter table public.students
  add constraint students_passport_photo_source_check
  check (passport_photo_source is null or passport_photo_source in ('genuine', 'ai_placeholder'));

-- Existing non-empty paths are treated as genuine/unknown and are never overwritten.
update public.students
set passport_photo_source = 'genuine'
where nullif(trim(passport_photo_path), '') is not null
  and passport_photo_source is null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-passport-photos',
  'student-passport-photos',
  false,
  1048576,
  array['image/webp']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = 1048576,
    allowed_mime_types = array['image/webp']::text[];

-- No direct anon/authenticated Storage object policies are added. Access is brokered
-- through the JWT-verified Edge Function, which checks platform_admins and tenant scope.
