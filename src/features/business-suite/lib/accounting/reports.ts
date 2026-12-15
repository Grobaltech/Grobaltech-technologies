import { supabase } from '../../../../lib/supabase'

export interface TrialBalanceRow {
  accountId: string; accountNumber: string; accountName: string; rootType: string
  openingDebit: number; openingCredit: number; periodDebit: number; periodCredit: number
  closingDebit: number; closingCredit: number
}
export interface ProfitAndLossRow {
  accountId: string; accountNumber: string; accountName: string; rootType: string; accountType: string; amount: number
}
export interface BalanceSheetRow {
  accountId: string; accountNumber: string; accountName: string; rootType: string; accountType: string; balance: number
}
type Account = { id: string; account_number: string; name: string; root_type: string; account_type: string }
type Entry = { account_id: string; posting_date: string; debit: number | string; credit: number | string; cost_center_id: string | null }
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

async function getAccounts(tenantId: string): Promise<Account[]> {
  const { data, error } = await supabase.from('business_suite_chart_of_accounts')
    .select('id,account_number,name,root_type,account_type')
    .eq('tenant_id', tenantId).eq('is_group', false).eq('is_active', true)
    .order('account_number')
  if (error) throw new Error(error.message)
  return (data ?? []) as Account[]
}

/** Read ledger rows in bounded pages so reports are not silently capped at the API default. */
async function getEntries(tenantId: string, filters: {
  fromDate?: string; toDate?: string; beforeDate?: string; costCenterId?: string
}): Promise<Entry[]> {
  const rows: Entry[] = []
  const pageSize = 1000
  for (let from = 0; ; from += pageSize) {
    let query = supabase.from('business_suite_gl_entries')
      .select('account_id,posting_date,debit,credit,cost_center_id')
      .eq('tenant_id', tenantId)
      .order('posting_date').order('id')
      .range(from, from + pageSize - 1)
    if (filters.fromDate) query = query.gte('posting_date', filters.fromDate)
    if (filters.toDate) query = query.lte('posting_date', filters.toDate)
    if (filters.beforeDate) query = query.lt('posting_date', filters.beforeDate)
    if (filters.costCenterId) query = query.eq('cost_center_id', filters.costCenterId)
    const { data, error } = await query
    if (error) throw new Error(error.message)
    const page = (data ?? []) as Entry[]
    rows.push(...page)
    if (page.length < pageSize) break
  }
  return rows
}
const totalsByAccount = (entries: Entry[]) => {
  const totals = new Map<string, { debit: number; credit: number }>()
  for (const entry of entries) {
    const current = totals.get(entry.account_id) ?? { debit: 0, credit: 0 }
    current.debit += Number(entry.debit); current.credit += Number(entry.credit)
    totals.set(entry.account_id, current)
  }
  return totals
}

export async function getTrialBalance(tenantId: string, fromDate: string, toDate: string, costCenterId?: string): Promise<TrialBalanceRow[]> {
  const [accounts, openingEntries, periodEntries] = await Promise.all([
    getAccounts(tenantId),
    getEntries(tenantId, { beforeDate: fromDate, costCenterId }),
    getEntries(tenantId, { fromDate, toDate, costCenterId }),
  ])
  const opening = totalsByAccount(openingEntries), period = totalsByAccount(periodEntries)
  return accounts.map(account => {
    const o = opening.get(account.id) ?? { debit: 0, credit: 0 }
    const p = period.get(account.id) ?? { debit: 0, credit: 0 }
    const netOpening = round2(o.debit - o.credit), netClosing = round2(netOpening + p.debit - p.credit)
    return {
      accountId: account.id, accountNumber: account.account_number, accountName: account.name, rootType: account.root_type,
      openingDebit: netOpening > 0 ? netOpening : 0, openingCredit: netOpening < 0 ? Math.abs(netOpening) : 0,
      periodDebit: round2(p.debit), periodCredit: round2(p.credit),
      closingDebit: netClosing > 0 ? netClosing : 0, closingCredit: netClosing < 0 ? Math.abs(netClosing) : 0,
    }
  })
}

export async function getProfitAndLoss(tenantId: string, fromDate: string, toDate: string, costCenterId?: string) {
  const [accounts, entries] = await Promise.all([
    getAccounts(tenantId), getEntries(tenantId, { fromDate, toDate, costCenterId }),
  ])
  const totals = totalsByAccount(entries), income: ProfitAndLossRow[] = [], expenses: ProfitAndLossRow[] = []
  let totalIncome = 0, totalExpenses = 0
  for (const account of accounts) {
    if (account.root_type !== 'income' && account.root_type !== 'expense') continue
    const value = totals.get(account.id) ?? { debit: 0, credit: 0 }
    const amount = account.root_type === 'income' ? round2(value.credit - value.debit) : round2(value.debit - value.credit)
    const row = { accountId: account.id, accountNumber: account.account_number, accountName: account.name, rootType: account.root_type, accountType: account.account_type, amount }
    if (account.root_type === 'income') { income.push(row); totalIncome += amount }
    else { expenses.push(row); totalExpenses += amount }
  }
  totalIncome = round2(totalIncome); totalExpenses = round2(totalExpenses)
  return { income, expenses, totalIncome, totalExpenses, netProfit: round2(totalIncome - totalExpenses) }
}

export async function getBalanceSheet(tenantId: string, asOfDate: string, fiscalYearStartDate?: string, costCenterId?: string) {
  const [accounts, entries] = await Promise.all([
    getAccounts(tenantId), getEntries(tenantId, { toDate: asOfDate, costCenterId }),
  ])
  const totals = totalsByAccount(entries)
  const assets: BalanceSheetRow[] = [], liabilities: BalanceSheetRow[] = [], equity: BalanceSheetRow[] = []
  let totalAssets = 0, totalLiabilities = 0, totalEquity = 0
  for (const account of accounts) {
    if (!['asset','liability','equity'].includes(account.root_type)) continue
    const value = totals.get(account.id) ?? { debit: 0, credit: 0 }
    const balance = account.root_type === 'asset' ? round2(value.debit-value.credit) : round2(value.credit-value.debit)
    const row = { accountId: account.id, accountNumber: account.account_number, accountName: account.name, rootType: account.root_type, accountType: account.account_type, balance }
    if (account.root_type === 'asset') { assets.push(row); totalAssets += balance }
    else if (account.root_type === 'liability') { liabilities.push(row); totalLiabilities += balance }
    else { equity.push(row); totalEquity += balance }
  }
  const fyStart = fiscalYearStartDate || `${asOfDate.slice(0,4)}-01-01`
  const pl = await getProfitAndLoss(tenantId, fyStart, asOfDate, costCenterId)
  return { assets, liabilities, equity, totalAssets: round2(totalAssets), totalLiabilities: round2(totalLiabilities), totalEquity: round2(totalEquity), netProfit: pl.netProfit }
}

export async function getGeneralLedgerDetail(tenantId: string, filters: {
  accountId?: string; fromDate?: string; toDate?: string; partyType?: string; partyId?: string
  voucherType?: string; costCenterId?: string; page?: number; pageSize?: number
}): Promise<{ data: Record<string, unknown>[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }> {
  const page = Math.max(1, filters.page ?? 1), pageSize = Math.min(500, Math.max(1, filters.pageSize ?? 50))
  let query = supabase.from('business_suite_gl_entries')
    .select('id,posting_date,account_id,debit,credit,party_type,party_id,voucher_type,voucher_id,voucher_number,cost_center_id,remarks,created_at', { count: 'exact' })
    .eq('tenant_id', tenantId).order('posting_date', { ascending: false }).order('created_at', { ascending: false })
  if (filters.accountId) query = query.eq('account_id', filters.accountId)
  if (filters.fromDate) query = query.gte('posting_date', filters.fromDate)
  if (filters.toDate) query = query.lte('posting_date', filters.toDate)
  if (filters.partyType) query = query.eq('party_type', filters.partyType)
  if (filters.partyId) query = query.eq('party_id', filters.partyId)
  if (filters.voucherType) query = query.eq('voucher_type', filters.voucherType)
  if (filters.costCenterId) query = query.eq('cost_center_id', filters.costCenterId)
  const { data, error, count } = await query.range((page-1)*pageSize, page*pageSize-1)
  if (error) throw new Error(error.message)
  const accountIds = [...new Set((data ?? []).map(row => row.account_id))]
  const { data: accounts, error: accountError } = accountIds.length
    ? await supabase.from('business_suite_chart_of_accounts').select('id,account_number,name').eq('tenant_id', tenantId).in('id', accountIds)
    : { data: [], error: null }
  if (accountError) throw new Error(accountError.message)
  const accountMap = new Map((accounts ?? []).map(a => [a.id, a]))
  const rows = (data ?? []).map(row => {
    const account = accountMap.get(row.account_id)
    return { ...row, accountNumber: account?.account_number, accountName: account?.name }
  })
  const total = count ?? 0
  return { data: rows, pagination: { page, pageSize, total, totalPages: Math.ceil(total/pageSize) } }
}
