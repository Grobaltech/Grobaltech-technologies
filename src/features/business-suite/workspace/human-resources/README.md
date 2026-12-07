# Human Resources & Payroll

This folder owns the Human Resources and Payroll module for Grobaltech Business Suite.

## Scope

- Employee directory and confidential personnel profiles.
- Departments, job positions and reporting lines.
- Employment types, contracts and employee lifecycle.
- Attendance, shifts, timesheets and overtime.
- Leave types, balances, requests and approvals.
- Payroll periods, earnings, allowances, deductions, approvals and payslips.
- Integration with Accounting for approved payroll liabilities and payments.

## Folder structure

- `types/`: employee, department, leave, attendance and payroll contracts.
- `config/`: status labels and HR section definitions.
- `components/`: focused HR and payroll panels.
- `pages/`: workspace HR page.
- `index.ts`: public module exports.

## Privacy and payroll safeguards

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Enforce tenant isolation and role-based access through database RLS and server-side checks.
- Restrict sensitive personal, salary, bank and identity data to explicitly authorised roles.
- Keep employee self-service access limited to the employee's own permitted records.
- Separate HR administration, attendance supervision, payroll preparation, payroll approval and payment permissions.
- Preserve audit history for changes to employee records, attendance, leave and payroll.
- Payroll rules, statutory deductions, currency and reporting obligations must be configured for the tenant's jurisdiction; do not hardcode statutory rates.
- Approved payroll must reconcile to Accounting through controlled, idempotent postings.
- Do not expose payslips or employee data across tenants.

## Current status

The page, type contracts and UI foundation are present. Employee, attendance, leave and payroll records are not connected. No sample employees, balances, salary values, deductions or payslips have been fabricated. Writes and payroll processing remain disabled until schema, RLS, privacy, approval and accounting integrations are reviewed and tested.

No separate database, D1 database, authentication system or Cloudflare Worker is introduced.
