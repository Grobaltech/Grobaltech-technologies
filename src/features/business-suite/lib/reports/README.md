# Business Suite reports

## Converted

- `export.ts`: Excel workbook export, CSV export and print export.
- `index.ts`: public exports.

The export implementation uses the repository's existing `xlsx` and `papaparse` dependencies. It does not introduce ExcelJS or Next.js client directives. Print export delegates to the shared Business Suite print executor.

## Source report inventory reviewed

The original Smart ERP folder contains three database-backed report modules with 19 report functions:

- `sales.ts` — `getSalesSummary`, `getSalesByItem`, `getSalesByCustomer`, `getDailySales`, `getPaymentCollection`, `getTaxReport`.
- `inventory.ts` — `getStockBalance`, `getStockMovement`, `getPurchaseSummary`, `getPurchaseBySupplier`, `getItemProfitability`, `getAgedPayables`, `getReorderSuggestions`.
- `business-specific.ts` — `getServiceRevenue`, `getTechnicianPerformance`, `getTableTurnover`, `getMenuPerformance`, `getCategorySales`, `getItemVelocity`.

## Database migration boundary

Those 19 functions directly depend on the original Drizzle schema and legacy tables (including sales, sale items, purchases, warehouse stock, restaurant orders and work orders). That database layer has not yet been migrated into the Business Suite Supabase schema. Copying the Drizzle queries into this Vite application, or replacing them with guessed table names/RPCs, would create a misleading non-working conversion and risk tenant data isolation.

Accordingly, the database-backed report functions are intentionally not exposed as if they were operational. They must be converted against the actual Supabase schema and tenant RLS after the corresponding operational tables are ported. This is a known remaining part of this folder, not a completed conversion.

No tests or build were run.
