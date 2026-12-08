# Library

The school library is a tenant-scoped school department with two dedicated membership roles:

- **Librarian** (`librarian`): accountable for catalogue management, book copies, circulation, reservations, overdue tracking and library reports.
- **Assistant Librarian** (`assistant_librarian`): supports catalogue maintenance, issuing and returning books, reservations and overdue follow-up. This role does not grant general school administration access.

## Implemented structure

- `SchoolLibrary.tsx`: school dashboard workspace for catalogue, copy inventory, issue/return and reservation queues.
- `services/library.service.ts`: school-scoped Supabase reads and domain operations.
- `index.ts`: public module exports.
- `README.md`: module ownership and security notes.

## Data model

The central Supabase project owns these tables:

- `school_library_categories`: school-specific catalogue categories.
- `school_library_books`: bibliographic title records.
- `school_library_copies`: physical copies with unique school accession numbers, barcode, condition and availability.
- `school_library_loans`: issue, due date, return and borrower history.
- `school_library_reservations`: chronological title reservation queue.

Issue and return use transactional Postgres functions so copy availability and loan history change together. A partial unique index prevents the same physical copy from having two active loans. Overdue status is derived from the due date and active loan status; no nightly job is needed.

## Access and appointment rules

- Both roles are school membership roles stored in the existing `school_members.role` enum.
- The School Director, Headteacher and Grobaltech Super Administrator can appoint library staff through the existing staff invitation and role-management workflow, subject to established leadership appointment restrictions.
- Library roles receive access only to the library workspace and its RLS-protected tables. They do not inherit finance, staff management, academic administration or other unrelated permissions.
- School leadership and Grobaltech platform administrators can oversee the library. Library staff can manage catalogue and circulation records only within their own school.
- All tables have RLS enabled, use school-scoped foreign keys and explicit authenticated Data API grants. No separate Worker, database or D1 instance is used.

## Current functional scope

- Create and organize catalogue categories and book titles.
- Register physical copies with accession numbers, barcodes and condition.
- Issue copies to enrolled learners and record returns.
- View active loans and identify overdue items.
- Create and fulfil or cancel reservations.

Fines, borrower staff accounts, stocktaking sessions, barcode scanning hardware and automated reminder delivery remain future extensions and are not represented as implemented features.
