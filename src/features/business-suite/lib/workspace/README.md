# Business Suite workspace

Port of the four original files in Smart ERP's `src/lib/workspace/`.

## Files

- `types.ts`: typed dashboard block model and chart/quick-list data contracts.
- `defaults.ts`: original business-type-aware workspace layouts and default
  block configurations.
- `shortcut-catalog.ts`: module navigation shortcut catalog, deduplication,
  relative URL conversion and base-path stripping.
- `metrics.ts`: complete allow-list of the original 14 metrics, 7 charts and
  7 quick lists, with a tenant-scoped Supabase repository contract.
- `index.ts`: public exports.

## Data access conversion

The original metrics module issued Drizzle queries directly against the
legacy schema. Those tables and relationships are not a safe assumption for
the final Supabase Business Suite schema, so the port retains every metric,
chart and list key and delegates query execution to
`WorkspaceMetricsRepository`. Implement that adapter against the actual
Business Suite tables/RPCs before wiring dashboard widgets to live data.
Every repository method receives the active tenant ID and must enforce tenant
membership and row-level scope; never trust a tenant ID supplied by a widget
configuration. The registry rejects unknown keys and clamps quick-list limits.

## Routing and platform boundaries

Shortcut generation uses the Business Suite navigation module. Saved hrefs
remain relative so workspace layouts can be reused under each tenant/workspace
route. This folder is only dashboard configuration and data contracts; it
does not create a second authentication system or query other platform
features' private data.

No database migration is included because final workspace persistence and
metric query tables/RPCs must be reconciled with the central Supabase schema.
No build or tests were run.
