import { supabase } from '../../../../lib/supabase'

export type OperationType =
  | 'sale' | 'purchase' | 'payment' | 'stock_adjustment'
  | 'stock_transfer' | 'gift_card_sale' | 'pos_shift_close' | 'work_order_invoice'

type Settings = Record<string, string | boolean | null>
const REQUIREMENTS: Record<OperationType, {
  autoPostFlag: 'auto_post_sales' | 'auto_post_purchases'
  accounts: { field: string; label: string }[]
}> = {
  sale: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_income_account_id', label: 'Sales Revenue' },
    { field: 'default_receivable_account_id', label: 'Accounts Receivable' },
    { field: 'default_cash_account_id', label: 'Cash' },
  ] },
  purchase: { autoPostFlag: 'auto_post_purchases', accounts: [
    { field: 'default_payable_account_id', label: 'Accounts Payable' },
    { field: 'default_cash_account_id', label: 'Cash' },
  ] },
  payment: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_cash_account_id', label: 'Cash' },
    { field: 'default_receivable_account_id', label: 'Accounts Receivable' },
    { field: 'default_payable_account_id', label: 'Accounts Payable' },
  ] },
  stock_adjustment: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_stock_account_id', label: 'Stock / Inventory' },
    { field: 'default_stock_adjustment_account_id', label: 'Stock Adjustment' },
  ] },
  stock_transfer: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_stock_account_id', label: 'Stock / Inventory' },
  ] },
  gift_card_sale: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_gift_card_liability_account_id', label: 'Gift Card Liability' },
    { field: 'default_cash_account_id', label: 'Cash' },
  ] },
  pos_shift_close: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_cash_over_short_account_id', label: 'Cash Over/Short' },
    { field: 'default_cash_account_id', label: 'Cash' },
  ] },
  work_order_invoice: { autoPostFlag: 'auto_post_sales', accounts: [
    { field: 'default_income_account_id', label: 'Sales Revenue' },
    { field: 'default_receivable_account_id', label: 'Accounts Receivable' },
    { field: 'default_cash_account_id', label: 'Cash' },
  ] },
}

/** Client-safe equivalent of the source preflight guard. Throws a typed error instead of returning NextResponse. */
export async function requireAccountingConfig(tenantId: string, operation: OperationType): Promise<void> {
  const { data, error } = await supabase
    .from('business_suite_accounting_settings')
    .select('*')
    .eq('tenant_id', tenantId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return
  const settings = data as Settings
  const requirements = REQUIREMENTS[operation]
  if (!settings[requirements.autoPostFlag]) return
  const missing = requirements.accounts.filter(account => !settings[account.field]).map(account => account.label)
  if (operation === 'purchase' && !settings.default_stock_account_id && !settings.default_cogs_account_id) {
    missing.push('Stock/Inventory or Cost of Goods Sold')
  }
  if (missing.length) {
    const message = `Accounting not configured: missing ${missing.join(', ')}. Go to Settings → Accounting to configure default accounts.`
    throw Object.assign(new Error(message), { code: 'GL_ACCOUNTS_MISSING' })
  }
}
