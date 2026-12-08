# Inventory & Assets

item catalogue, stock receipts/issues, stores, suppliers, purchase requests, approvals, asset register, maintenance, depreciation records and stock reports.

## Planned module structure

- `components/`: module-specific reusable UI
- `pages/`: route-level screens
- `services/`: Supabase queries and domain operations
- `hooks/`: module-specific React hooks
- `types/`: TypeScript domain types
- `utils/`: pure helpers and validation

Create these subfolders when their first real implementation is added; avoid empty placeholder files and duplicate shared abstractions.

## Architecture rules

- Use the existing central Supabase project and authenticated user identity.
- Every school-owned record and query must be scoped by the resolved school membership and protected by database Row Level Security.
- Do not introduce a separate Worker, database, or hardcoded demo-school dependency.
- Preserve existing application routes, shared theme and compatibility imports.
- Keep business logic in services and presentation in components/pages.
