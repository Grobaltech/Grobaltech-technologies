# Shared

Only cross-domain reusable code belongs here. Keep domain-specific logic in its owning module.

## Current shared layers

- `types/index.ts`: institution, borrower and loan-product contracts.
- `config.ts`: shared form styling, staff roles and expense categories.
- `utils/format.ts`: currency formatting.
- `services/institutionService.ts`: authenticated user, active institution membership and institution context resolution. The workspace uses this before loading tenant data.
- `components/LendingPanelState.tsx`: reusable notice and empty-state presentation.
- `hooks/useLendingAction.ts`: shared async action state for module workflows.

Each subfolder has its own README and barrel export. Supabase services must retain institution-level scope and rely on RLS for authorization.
