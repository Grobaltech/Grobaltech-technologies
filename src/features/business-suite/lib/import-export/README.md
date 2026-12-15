# Business Suite Import / Export

Converted from all six original Smart ERP files in `src/lib/import-export/`.

- `entity-config.ts`: source entity registry, import/export fields, business-type-specific columns, child records and unique-match fields.
- `export-utils.ts`: CSV, XLSX and import-template generation plus parent/child flattening. Uses browser-compatible SheetJS output rather than Node `Buffer`/ExcelJS.
- `import-utils.ts`: CSV/XLSX parsing, column mapping and row validation; preserves the source limits and validation behavior.
- `import-job-store.ts`: ephemeral browser progress state; unlike the original server global, it is not durable across reloads or tabs.
- `lookup-cache.ts`: tenant-scoped Supabase lookup resolution with batching and TTL; only explicitly approved lookup tables are allowed.
- `run-import-job.ts`: delegates writes to the trusted `business-suite-import-job` Edge Function. The original Drizzle transaction runner is not shipped into the browser.

## Integration dependencies and limits

The app must have `papaparse` and `xlsx` installed. XLSX parsing and generation are browser-compatible. Confirm the central Supabase client import and the actual table/column names before wiring screens.

The secure import Edge Function is a required backend dependency and is not created by this folder conversion. Until it is implemented and deployed, import validation and templates work, but database imports will fail with a missing-function response. Importable entity schemas must be migrated before enabling each entity. The registry retains export-only entities from the original source; their actual Supabase queries belong to the respective module services.

Tenant authorization, permission enforcement, duplicate handling, lookup auto-creation, vehicle compatibility writes and audit/activity events must be implemented server-side before production imports are enabled.
