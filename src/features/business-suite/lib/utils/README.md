# Business Suite utilities

Port of the original Smart ERP `src/lib/utils/` folder. All 16 source files
have a corresponding React/TypeScript implementation here.

## Included

- Activity logging contracts and human-readable activity descriptions.
- Country, currency, date and time formatting helpers.
- Currency arithmetic, exchange-rate lookup and formatting.
- File cleanup orchestration, item display/search helpers and menu availability.
- POS payment-method calculations and validation.
- Reserved tenant slugs, LIKE-pattern escaping and HTML sanitization.
- Tax-template calculation, document tax recalculation and legacy flat-rate tax
  compatibility helpers.
- Form, numeric and password validation.

## Supabase integration boundaries

The original activity logger and file cleanup helpers directly queried the
legacy Drizzle database and R2. Those dependencies are removed. Configure
`configureActivityLogWriter` with the authenticated tenant-scoped activity
service. Create a `FileCleanupAdapter` backed by the Business Suite Supabase
Storage/file services and use `createFileCleanupService`.

Tax-template resolution now accepts a `TaxTemplateRepository`. Implement its
four methods with Supabase queries that always constrain records by
`tenantId`; transaction template IDs are resolved within that same tenant.
Existing callers that passed a Drizzle database to
`recalculateDocumentTax` must be updated to pass this repository adapter.

The POS shift aggregation function remains a typed placeholder, as in the
source; actual aggregation belongs in a trusted tenant-scoped data service.

## Important operational notes

- The country list and banknote suggestions are defaults, not legal or banking
  advice. Country defaults fall back to USD rather than the source project's
  Sri Lankan Rupee default; tenant currency settings must override this.
- Exchange-rate fallback values are approximate and explicitly marked as
  fallback. Do not use them for accounting settlement, tax filing or payment
  authorization. Persisted financial transactions should retain their original
  currency and approved rate.
- Browser HTML sanitization is DOM-based. Its server fallback is regex-based
  and is not a substitute for a maintained server-side HTML sanitizer when
  rendering untrusted rich content.
- LIKE escaping only escapes wildcard characters; continue using parameterized
  Supabase/Postgres queries.
- The legacy flat-rate tax module is retained for compatibility. New document
  calculations should use tenant tax templates.
