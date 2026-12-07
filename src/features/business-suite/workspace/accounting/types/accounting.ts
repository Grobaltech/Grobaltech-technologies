export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense'
export type AccountStatus = 'active' | 'inactive'
export type JournalStatus = 'draft' | 'pending_approval' | 'posted' | 'reversed'
export type ReconciliationStatus = 'not_started' | 'in_progress' | 'reconciled'

export interface ChartOfAccount {
  id: string
  tenantId: string
  code: string
  name: string
  type: AccountType
  parentAccountId: string | null
  status: AccountStatus
  isSystemAccount: boolean
}

export interface JournalLine {
  accountId: string
  description: string
  debit: number
  credit: number
}

export interface JournalEntry {
  id: string
  tenantId: string
  reference: string
  date: string
  description: string
  status: JournalStatus
  lines: JournalLine[]
}

export interface FinancialAccount {
  id: string
  tenantId: string
  name: string
  institution: string | null
  currencyCode: string
  openingBalance: number
  reconciliationStatus: ReconciliationStatus
}

export interface ExpenseRecord {
  id: string
  tenantId: string
  reference: string
  date: string
  description: string
  accountId: string
  amount: number
  status: 'draft' | 'pending_approval' | 'approved' | 'paid' | 'void'
}
