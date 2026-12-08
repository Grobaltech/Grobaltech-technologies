# Reports & Analytics

The school reports module consolidates operational data from existing school feature tables. It does not maintain a second reporting database.

## Module structure

- `SchoolReports.tsx`: report filters, summary cards, report views, CSV export and print action
- `services/reports.service.ts`: tenant-scoped report queries and aggregations
- `index.ts`: public module exports

## Current reports

- Enrolment by class, boarder/day status and learner totals
- Academic performance using weighted assessment marks, class averages and a 50% reporting pass threshold
- Attendance totals, present/late/absent counts and class attendance rates
- Fees assessed, collections, outstanding balance and expenses
- Active staff appointments grouped by job title
- Inventory catalogue, fixed asset book values and term stock movements

## Filters and outputs

Reports are filtered by academic year and term. A class filter narrows learner, academic, attendance and finance reporting to the selected class. Summary and academic learner reports can be exported as CSV; the browser print action supports print-to-PDF.

## Access and data security

- All queries are scoped to the active `school_id`.
- Existing Supabase RLS remains the authority for access to source records.
- Finance summaries are shown only to platform administrators, school leadership and bursar roles.
- No new tables, roles, provider credentials, database or Worker are introduced.

## Calculation notes

- Academic averages are weighted by each assessment's configured weight and normalized against its maximum score.
- The pass-rate summary uses 50% as a reporting threshold; official grading remains governed by the school's configured grading profile.
- Attendance counts present and late as attended; excused, sick and permission records remain in the denominator as recorded attendance entries.
- Outstanding fees are a management estimate of selected-term assessments less payments recorded during the selected term period. It is not a replacement for the learner account ledger or cashbook.
- Inventory receipt value is the value of receipts recorded during the selected period, not a valuation of current on-hand stock.

## Future extensions

Individual learner report cards, official term report PDFs with QR verification, promotion and cohort trends, printable class registers, reconciliation and scheduled report distribution.
