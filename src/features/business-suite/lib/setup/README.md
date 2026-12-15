# Business Suite setup defaults

This folder contains framework-independent setup-wizard reference data ported from
Smart ERP:

- `country-wise-tax.ts`: country-code lookup, default tax templates, tax-inclusive
  suggestions, and country/business-type guidance.
- `seed-data.ts`: business-type categories, auto-service groups, cancellation
  reasons, vehicle makes/models, vehicle types, inspection templates, insurance
  defaults, print document types, and fiscal-year defaults.
- `index.ts`: public exports.

## Deliberately not ported as browser-side database code

The original `create-seed-data.ts` and `transaction-safety.ts` directly use
Drizzle transactions, the legacy schema, password hashes, and legacy tenant
membership tables. Those operations must be reimplemented as trusted Supabase
RPCs/Edge Functions using Grobaltech Auth and Business Suite tenant membership.
They must not be called from the browser or copied with their old database
assumptions.

The original test/demo scripts are not production modules and are not shipped
in this runtime folder. Country tax rates are suggestions only; businesses
must confirm current local tax obligations before applying them.
