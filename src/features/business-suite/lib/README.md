# Business Suite library

This directory contains Business Suite-only domain helpers. It is not a
shared application service layer for School Management, Money Lending,
Hospital EMR, Social Publisher or Grobaltech's internal CRM.

## Standalone root helpers

- `edge-db.ts`: edge-safe tenant lookup facade backed by an injected
  repository and the platform's short-lived tenant cache. Supply a repository
  using the approved central Supabase tenant/membership schema.
- `error-reporter.ts`: browser error capture, batching, deduplication and
  rate limiting. Configure a trusted reporting endpoint or sender before
  initializing capture.
- `terminology.ts`: original labels for retail, restaurant, supermarket,
  auto-service and dealership workspaces.
- `utils.ts`: shared `cn` Tailwind class merge helper.
- `index.ts`: exports the standalone helpers.

## Remaining integration work

The legacy Drizzle database layer is not copied into this React application.
The original database schema must be reconciled table-by-table with the
central Supabase schema, tenant membership model and RLS policies. Until then,
legacy audit and database-backed report queries cannot be considered
production-ready. Workspace metrics similarly require a repository adapter.
Do not bypass RLS or create a second database/authentication system to make
legacy queries work.

See each folder README for outstanding Edge Function deployment, migration,
provider configuration and adapter requirements. Database migrations have
not been applied, Edge Functions have not been deployed, and no build or
tests were run as part of this folder conversion.
