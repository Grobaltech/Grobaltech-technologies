alter table public.school_teacher_assignments
  add column if not exists is_demo_data boolean not null default false;
comment on column public.school_teacher_assignments.is_demo_data is
  'True only for sample teacher allocations created for demonstration or testing.';
