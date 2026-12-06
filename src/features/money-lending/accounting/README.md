# Money Lending Accounting

This feature is the accounting workspace for each lending institution. It is tenant-scoped through the institution membership and RLS policies.

## Current modules

- **Cashbook:** operational repayment and approved/paid expense summary. This remains separate from the general ledger until explicit source-account mappings are configured.
- **Chart of accounts:** institution-owned asset, liability, equity, income and expense accounts. The standard chart initializer only inserts missing codes for the current institution.
- **Journal entries:** manual double-entry journals. Posting is handled by the transactional `lending_post_journal` RPC and accepts only active accounts belonging to the current institution. Debits and credits must balance in one currency.
- **Trial balance:** balances calculated from posted journal lines, grouped by currency.

## Access and controls

- Directors and accountants can maintain accounts and post journals.
- Other institution members can view ledger data subject to their membership permissions.
- Accounts, journals and journal lines are protected by institution-level RLS.
- Deferred database constraint triggers enforce that a posted journal has at least two lines and balanced debit and credit totals. This also prevents bypassing the posting RPC with direct API inserts.
- Posted journals are immutable from the client interface.

## Deliberate accounting boundary

Existing loan repayments, disbursements, expenses and payroll are **not automatically journalized**. Source-to-account mappings, cash/bank controls and reversal policies must be agreed before automation, otherwise the system could create misleading financial statements. Bank reconciliation, profit and loss, balance sheet and cash-flow statements are later phases.
