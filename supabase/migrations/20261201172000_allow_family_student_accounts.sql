drop index if exists public.students_auth_user_id_unique;
create index if not exists students_auth_user_id_idx on public.students(auth_user_id) where auth_user_id is not null;