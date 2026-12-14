# Money Lending feature architecture

Money Lending follows the modular folder convention used by Hospital Management. The public route continues to import `LendingOperations.tsx`, which is a stable facade over the workspace implementation.

## Domain modules

- `dashboard/`: portfolio overview and operational summaries
- `borrowers/`: borrower onboarding, KYC and borrower records
- `loan-products/`: product rules, pricing and repayment terms
- `loan-applications/`: applications and applicant workflow
- `inspections/`: field verification and inspection reports
- `approvals/`: credit decisions and approval controls
- `disbursements/`: loan release and disbursement records
- `repayments/`: payment capture, allocation and receipts
- `collections/`: arrears, schedules and follow-up work
- `expenses/`: operational expenses and approval
- `branches/`: branch directory and branch operations
- `hr/`: recruitment, employee records, attendance and payroll
- `accounting/`: financial ledgers and reconciliation
- `reports/`: operational and financial reporting
- `settings/`: institution configuration and access settings
- `shared/`: reusable types, configuration, UI, hooks, services and utilities
- `workspace/`: authenticated workspace composition

## Refactoring rule

New domain work belongs in its matching module. Keep cross-domain presentation and data access in shared modules only when genuinely reusable. Do not add new workflows to the legacy workspace component; extract them into the owning domain and compose them through the workspace.

The existing workspace was moved without changing its business logic. Shared types, styling constants, role/category configuration and currency formatting were extracted first. Existing route imports remain compatible through the facade.

## Loan pricing rules (Phase 1)

- **Flat:** the configured percentage is applied to the original principal for the full loan term.
- **Reducing balance:** the configured full-term percentage is divided across the scheduled instalments; interest is calculated against the principal outstanding before each equal-principal instalment.
- **Fixed fee:** the configured value is a fixed amount in the product currency, not a percentage.
- Instalment count is derived from the product frequency and term. Rounding differences are carried into the final instalment so schedule totals reconcile to the approved loan totals.
- The application calculator and disbursement schedule use the same pricing semantics.

Existing loan records are not silently repriced by this change. Historical and already-approved loans require a separate reconciliation before any adjustment.

## Institution-level accounting recognition

- Interest income recognition is configurable per lending institution: accrual or cash basis.
- Each institution has its own `lending_accounting_settings` row; new institutions receive an accrual default. One tenant's selection never changes another tenant's setting.
- Only a member with the `director` role for that institution can change the preference. Other authorised institution members can read it.
- Changes are recorded in the institution audit log. Changing the preference does not rewrite historical journals, repayments, or loan schedules.
- Accounting posting/reporting workflows must read the institution's setting before recognising interest: accrual recognises interest when due; cash recognises it when collected. This setting UI and storage are the configuration foundation; automated interest journal posting remains part of the accounting completion work.
