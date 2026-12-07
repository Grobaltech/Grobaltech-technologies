# Point of Sale

This folder owns the point of sale module for Grobaltech Business Suite.

## Scope

Checkout sessions, tills, receipts, payment methods, refunds and cashier shifts. Must support category-specific checkout flows.

## Implementation rules

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Scope every read and write to the active tenant and enforce access with database RLS.
- Do not add a separate database, authentication system or Cloudflare Worker.
- Keep shared UI and types in `../shared` only when they are genuinely reusable across modules.
- Build and verify this module independently before connecting its production workflows.
- Keep category-specific behaviour configurable; do not assume every business category uses identical workflows.


## Database foundation prepared

The reviewed migration is:
`supabase/migrations/20261207130000_business_suite_pos_foundation.sql`

It defines tenant-scoped foundations for:
- Business Suite memberships and roles
- Branches and checkout registers
- Product categories and products/services
- Cashier shifts
- Sales and sale line items
- Sale payments

Every operational table carries the existing `grobaltech_tenants.id` as `tenant_id`, uses tenant-composite foreign keys where records relate to one another, and enables RLS. The private access helper verifies that the tenant is active and has the `business_suite` feature key, then checks its owner or active membership.

**Important:** this is a repository migration only. It has not been executed against the connected Supabase project. The POS UI must remain non-writing until the migration is reviewed and deliberately applied, then tested with separate tenant accounts and roles.

Branch-level row restrictions, stock ledger movements, payment-provider settlement, receipt numbering, and accounting journal integration are later stages; they must be designed before those capabilities are enabled.


## Product catalogue interface

The catalogue screen now has search controls for product name, SKU and barcode, filters for physical products/services and active/inactive status, and columns prepared for cost price, selling price, stock and status. It intentionally renders no fabricated catalogue rows. Stock remains unavailable until a stock movement ledger is implemented. The add-item action remains disabled until the migration is applied and role permissions are verified.
