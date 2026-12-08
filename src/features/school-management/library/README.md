# Library

The school library is a tenant-scoped school department with two dedicated membership roles:

- **Librarian** (`librarian`): accountable for catalogue management, book copies, circulation, reservations, overdue tracking and library reports.
- **Assistant Librarian** (`assistant_librarian`): supports catalogue maintenance, issuing and returning books, reservations and overdue follow-up. This role does not grant general school administration access.

## Planned module structure

- `components/`: module-specific reusable UI
- `pages/`: route-level screens
- `services/`: Supabase queries and domain operations
- `hooks/`: module-specific React hooks
- `types/`: library domain types
- `utils/`: pure helpers and validation

Create these subfolders when their first real implementation is added; avoid empty placeholder files and duplicate shared abstractions.

## Access and appointment rules

- Both roles are school membership roles stored in the existing `school_members.role` enum.
- The School Director, Headteacher and Grobaltech Super Administrator can appoint library staff through the existing staff invitation and role-management workflow, subject to the established leadership appointment restrictions.
- Library roles must not be added to finance, staff management, academic administration or other unrelated permission groups.
- Library data will use the existing central Supabase project, school-scoped records and Row Level Security. No separate Worker or database is permitted.

## Functional scope

Catalogue and categories, accession numbers and individual copies, borrower lookup, issue/return, renewals, reservations, overdue tracking, fines where approved by school policy, stocktaking and library reports.
