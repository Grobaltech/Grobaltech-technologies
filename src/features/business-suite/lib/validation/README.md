# Business Suite validation

Port of Smart ERP's `src/lib/validation/` into the Vite/React Business Suite
feature. It includes all 33 original domain schema modules, the original
helper module, and public barrel exports.

## Structure

- `helpers.ts`: standard Web Request/Response validation helpers and null /
  empty-string preprocessing.
- `schemas/`: Zod schemas for accounts, accounting, AI, auth, chat,
  commissions, customers, dealership, files, gift cards, held sales, HR,
  insurance, items, labels, layaways, loyalty, POS, public forms, purchases,
  restaurants, permissions, sales, service types, settings, stock, suppliers,
  system control, users, vehicles, waste logs and work orders.
- `index.ts`: public exports for helpers and schemas.

## React and Supabase integration

The original helper returned Next.js `NextResponse` objects. This port uses
the standard Web `Response.json()` API, so it does not introduce Next.js
route handlers or framework-specific dependencies. React forms can consume
Zod schemas directly; server/Edge handlers can use the Request helpers.

These schemas validate payload shape only. They do not replace Supabase Row
Level Security, tenant authorization, database constraints, or trusted
server-side validation. Tenant IDs and permission claims must be derived from
the authenticated session and checked by the backend, never trusted from a
client-submitted payload.

Zod is required as a runtime dependency. No database migration is required.
