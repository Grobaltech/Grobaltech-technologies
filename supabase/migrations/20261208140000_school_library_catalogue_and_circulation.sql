-- School library catalogue, copy inventory, circulation and reservations.
-- Every row is scoped to a school tenant and protected by library-role RLS.

create table public.school_library_categories (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  description text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id,id),
  unique (school_id,name)
);
create table public.school_library_books (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  category_id uuid,
  isbn text,
  title text not null,
  author text,
  publisher text,
  edition text,
  publication_year integer check (publication_year is null or publication_year between 1400 and 2200),
  subject text,
  shelf_location text,
  description text,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id,id),
  constraint school_library_books_school_id_category_id_fkey
    foreign key (school_id,category_id)
    references public.school_library_categories(school_id,id)
    on delete set null (category_id)
);
create table public.school_library_copies (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  book_id uuid not null,
  accession_number text not null,
  barcode text,
  condition text not null default 'good' check (condition in ('new','good','fair','damaged')),
  status text not null default 'available' check (status in ('available','issued','lost','damaged','withdrawn')),
  acquired_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id,id),
  unique (school_id,accession_number),
  foreign key (school_id,book_id) references public.school_library_books(school_id,id) on delete restrict
);
create table public.school_library_loans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  copy_id uuid not null,
  student_id uuid,
  borrower_user_id uuid references auth.users(id) on delete restrict,
  issued_at timestamptz not null default now(),
  due_on date not null,
  returned_at timestamptz,
  status text not null default 'issued' check (status in ('issued','returned','lost')),
  issued_by uuid references auth.users(id) on delete set null,
  returned_by uuid references auth.users(id) on delete set null,
  issue_notes text,
  return_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((student_id is not null)::integer + (borrower_user_id is not null)::integer = 1),
  check ((status = 'returned' and returned_at is not null) or (status <> 'returned' and returned_at is null)),
  foreign key (school_id,copy_id) references public.school_library_copies(school_id,id) on delete restrict,
  foreign key (school_id,student_id) references public.students(school_id,id) on delete restrict
);
create unique index school_library_one_open_loan_per_copy on public.school_library_loans(copy_id) where status='issued';
create index school_library_loans_school_due_idx on public.school_library_loans(school_id,due_on) where status='issued';
create index school_library_loans_student_idx on public.school_library_loans(school_id,student_id) where student_id is not null;
create table public.school_library_reservations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  book_id uuid not null,
  student_id uuid,
  borrower_user_id uuid references auth.users(id) on delete restrict,
  reserved_at timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting','fulfilled','cancelled','expired')),
  fulfilled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((student_id is not null)::integer + (borrower_user_id is not null)::integer = 1),
  foreign key (school_id,book_id) references public.school_library_books(school_id,id) on delete restrict,
  foreign key (school_id,student_id) references public.students(school_id,id) on delete restrict
);
create index school_library_reservations_queue_idx on public.school_library_reservations(school_id,book_id,reserved_at) where status='waiting';

alter table public.school_library_categories enable row level security;
alter table public.school_library_books enable row level security;
alter table public.school_library_copies enable row level security;
alter table public.school_library_loans enable row level security;
alter table public.school_library_reservations enable row level security;

create policy "school library team read categories" on public.school_library_categories for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team manage categories" on public.school_library_categories for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team read books" on public.school_library_books for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team manage books" on public.school_library_books for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team read copies" on public.school_library_copies for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team manage copies" on public.school_library_copies for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team read loans" on public.school_library_loans for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team issue loans" on public.school_library_loans for insert to authenticated with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team update loans" on public.school_library_loans for update to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team read reservations" on public.school_library_reservations for select to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());
create policy "school library team manage reservations" on public.school_library_reservations for all to authenticated using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin()) with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','librarian','assistant_librarian']::public.member_role[]) or private.is_platform_admin());

grant select,insert,update,delete on public.school_library_categories,public.school_library_books,public.school_library_copies,public.school_library_reservations to authenticated;
grant select,insert,update on public.school_library_loans to authenticated;
