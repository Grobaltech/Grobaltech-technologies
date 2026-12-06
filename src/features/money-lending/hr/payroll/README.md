# Payroll

Implemented in `PayrollManagement.tsx`.

- Prepare a draft pay run for a selected period and currency
- Calculate monthly, weekly or daily salary rates across the selected period
- Add employee-level allowances and deductions while a run is in draft
- Recalculate gross, deductions and net totals transactionally
- Approve payroll and record payment method/reference
- Preserve employee and salary snapshots on each payroll item

Database tables: `public.lending_payroll_runs` and `public.lending_payroll_items`.

PAYE, NSSF and other statutory deductions are not calculated automatically and must be verified and entered by the institution before approval.
