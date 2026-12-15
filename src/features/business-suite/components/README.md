# Business Suite feature components

This folder contains reusable UI components shared by Business Suite modules. Module-specific workflows and screens remain inside their respective `workspace/<module>/components/` folders. Tenant access, membership, permissions, and workspace-level components remain in `shared/`.

## Implemented reusable UI

- `ui/BusinessSuiteMetricCard.tsx` — consistent metric and summary card.
- `ui/BusinessSuiteSectionHeader.tsx` — section title, description, and optional action layout.
- `ui/BusinessSuiteStatusBadge.tsx` — semantic status label with success, warning, danger, info, and neutral tones.
- `ui/index.ts` and the root `index.ts` — public component exports.

These components are already used by the Inventory and Accounting screens. They are presentation components only; they do not fetch data, grant permissions, or replace Supabase row-level security.

## Reference-aligned component areas

The following folders preserve the category structure identified in the Retail Smart ERP reference. Empty folders are organizational placeholders, not implemented features. Add files only when a concrete component is needed and its responsibility is clear.

- `account/`
- `admin/`
- `ai/`
- `appointments/`
- `auth/`
- `chat/`
- `dashboard/`
- `documents/`
- `estimate/` and `estimates/`
- `files/`
- `import-export/`
- `inspection/`
- `labels/`
- `landing/`
- `layout/`
- `modals/`
- `notifications/`
- `pos/`
- `print/`
- `providers/`
- `reports/`
- `restaurant/`
- `viewers/`
- `work-order/`
- `workspace/`

Do not duplicate components already provided by `shared/components/`, and do not move module-specific components out of their workspace folders solely to fill these categories. The original source archive remains the reference for any later one-to-one source mapping.
