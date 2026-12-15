# Business Settings

This folder owns the workspace configuration foundation for Grobaltech Business Suite.

## Scope

- Company legal/trading identity and contact profile.
- Currency, locale, time zone, date and number display preferences.
- Business category configuration and category-specific options.
- Branches and operating locations.
- Receipt/document presentation settings.
- Tax registration and tax-rate configuration.
- Notification and operational approval preferences.

## Structure

- `types/`: typed settings contracts.
- `config/`: settings navigation, category catalogue and regional guidance.
- `components/`: dedicated panels for each settings area.
- `pages/`: settings workspace page.
- `index.ts`: public exports.

## Configuration safeguards

- Business category is selected during onboarding; changing it is not an ordinary preference and requires an approved migration path.
- Do not assume a currency, locale, time zone or tax rate. Load these from verified tenant configuration.
- Tax settings must be validated for the tenant's jurisdiction before they affect transactions.
- Receipt numbering and transaction facts must come from transactional services, not editable print preferences.
- Existing transactions must preserve their original currency and tax treatment.
- Branch changes must respect tenant membership and branch-level permissions.
- Settings that alter approvals, tax, financial records or operational controls must be audited.

## Security and data

Use the existing Grobaltech Supabase project, authentication and tenant architecture. Every read and write must be tenant-scoped and protected by RLS plus server-side permission checks. Do not introduce a separate database, D1 database, authentication system or Cloudflare Worker.

## Current status

The settings UI and type/configuration foundations are present. No settings are loaded or saved yet. The current tenant context does not expose the registered business category, so the page deliberately does not assume one. Branch management, tax rules, receipts, notifications and preferences remain unconnected. Save actions remain disabled until schema, RLS, validation, audit history and dependent-module behaviour are verified.
