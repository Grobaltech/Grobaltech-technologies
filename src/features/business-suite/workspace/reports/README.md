# Reports & Analytics

This folder owns reporting and analytics for Grobaltech Business Suite.

## Scope

- Sales summaries, item performance, discounts and returns.
- Purchase and supplier reporting.
- Stock-on-hand and stock movement reporting.
- Customer receivables and supplier payables.
- Financial statements and ledger reports from posted Accounting entries.
- HR attendance and payroll reports.
- Branch and operational performance comparisons.
- Date, branch, category, status and grouping filters.
- CSV, XLSX and PDF export definitions.

## Folder structure

- `types/`: report definitions, filters, requests, columns and results.
- `config/`: report catalogue and domain labels.
- `components/`: catalogue, filters, export and governance panels.
- `pages/`: workspace reports page.
- `index.ts`: public module exports.

## Data integrity and security

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Every report must be tenant-scoped and enforce database RLS.
- Apply branch and employee visibility restrictions before aggregating data.
- Check the user's permission for the report domain on every request.
- Restrict payroll, employee personal data and financial reports to authorised roles.
- Financial statements must use posted ledger entries only; operational screens or draft documents are not accounting balances.
- Define consistent date boundaries, timezone, currency precision and treatment of refunds/returns.
- Export generation must re-check permissions, audit generation and use controlled file delivery; never expose sensitive reports through public URLs.
- Scheduled delivery, if added, must use explicit tenant recipients, permissions and retention rules.

## Current status

The report catalogue, common filter/result contracts and UI foundation are present. No live source queries, report runs, schedules, exports or analytics data are connected. No figures have been fabricated. Report generation remains disabled until source schemas, RLS, permissions and secure export handling are reviewed and tested.

No separate database, D1 database, authentication system or Cloudflare Worker is introduced.
