alter table public.lending_borrowers
  add column if not exists guarantor_details jsonb not null default '{}'::jsonb;

comment on column public.lending_borrowers.guarantor_details is
  'Guarantor identity, contact, relationship, address, and verification details for the borrower.';
