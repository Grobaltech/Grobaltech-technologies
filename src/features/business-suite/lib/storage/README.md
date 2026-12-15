# Business Suite storage metadata

Port of the original Smart ERP `src/lib/storage/table-modules.ts`.

Provides module groupings, display labels, color metadata, per-row byte estimates,
excluded metadata tables, table-to-module lookup, MIME category classification,
and file category colors for storage usage visualizations.

## Integration boundary

This is display and estimation metadata only. It does not query storage, calculate
actual tenant usage, enforce quotas, or authorize file access.

The table registry retains the original logical table names. Several Business
Suite modules have since been migrated to Supabase-oriented schemas and some
operational modules are still pending conversion. Before connecting this registry
to live usage aggregation, reconcile every table name against the deployed
Business Suite schema and ensure aggregation is tenant-scoped and excludes
platform-owned data. Do not use estimated bytes-per-row as an authoritative
billing measurement.

File storage and access are handled by the Business Suite Supabase Storage
services in `../files/`; this folder only supplies reporting metadata.
