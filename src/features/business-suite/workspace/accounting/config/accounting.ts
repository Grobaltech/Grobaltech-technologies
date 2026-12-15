import type { AccountType, JournalStatus, ReconciliationStatus } from '../types/accounting'

export const accountTypeLabels: Record<AccountType, string> = {
  asset: 'Assets',
  liability: 'Liabilities',
  equity: 'Equity',
  income: 'Income',
  expense: 'Expenses',
}

export const journalStatusLabels: Record<JournalStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Pending approval',
  posted: 'Posted',
  reversed: 'Reversed',
}

export const reconciliationStatusLabels: Record<ReconciliationStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  reconciled: 'Reconciled',
}

export const accountingSections = [
  { key: 'chart-of-accounts', label: 'Chart of accounts', description: 'Organise assets, liabilities, equity, income and expenses.' },
  { key: 'journals', label: 'Journal entries', description: 'Review balanced entries and posting approvals.' },
  { key: 'cash-and-banks', label: 'Cash & bank accounts', description: 'Manage financial accounts and reconciliation.' },
  { key: 'expenses', label: 'Expenses', description: 'Capture and approve business expenditure.' },
  { key: 'reports', label: 'Financial reports', description: 'Prepare statements from posted ledger balances.' },
] as const
