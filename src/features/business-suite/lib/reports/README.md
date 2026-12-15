# Business Suite reports

Converted all 19 database-backed report functions from the original Smart ERP report folder to the Grobaltech React + Supabase architecture.

## Report modules
- `sales.ts` — six reports: sales summary, sales by item, sales by customer, daily sales with payment breakdown, payment collection from the GL, and monthly tax collected/paid.
- `inventory.ts` — seven reports: stock balance, stock movement, purchase summary, purchases by supplier, item profitability, aged payables, and reorder suggestions.
- `business-specific.ts` — six reports: auto-service revenue, technician performance, restaurant table turnover, menu performance, supermarket category sales, and item velocity.
- `export.ts` — Excel, CSV and print export.

## Supabase conversion
- All database reads use the shared Grobaltech Supabase client.
- Every table query is scoped by `tenant_id`; PostgreSQL RLS remains the enforcement boundary.
- Source Drizzle/Node imports and RetailSmart branding are removed.
- Aggregations are calculated from tenant-scoped result sets in the browser; report row limits are explicit to avoid unbounded fetches.
- Function signatures now accept `tenantId` and filters; they no longer accept a Drizzle database instance.
- Payment collection uses Business Suite GL entries; daily payment breakdown uses the migrated sale payments table.
- Aged payables currently uses unpaid purchase invoices. Legacy journal-entry payable overlays and payment-entry allocations are not merged into that report yet, to avoid double counting without a full payable-allocation reconciliation.

## Important limitations
- Reports return data available to the connected tenant. For large tenants, move heavy aggregations into indexed SQL views/RPCs with tenant checks rather than raising client row limits.
- Item profitability uses the current item cost price, not a historical cost layer or weighted-average cost at sale time.
- Salesperson grouping currently groups by creator user ID; resolving display names requires the staff profile mapping.
- Category and menu reports use current item/category names where the source does not store a historical snapshot.
- Excel/CSV/print export remains browser-side.
- No build or tests were run as part of this conversion.
