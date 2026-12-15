import { supabase } from '../../../../lib/supabase'
import { createGLEntries, type GLEntryInput } from './gl'

type DbOrTx = never
interface AccountingConfig {
  defaultReceivableAccountId: string | null
  defaultPayableAccountId: string | null
  defaultCashAccountId: string | null
  defaultBankAccountId: string | null
  defaultWriteOffAccountId: string | null
  defaultAdvanceReceivedAccountId: string | null
  defaultAdvancePaidAccountId: string | null
  currentFiscalYearId: string | null
}
export interface PaymentEntryData {
  id: string
  tenantId: string
  entryNumber: string
  paymentType: 'receive' | 'pay' | 'internal_transfer'
  postingDate: string
  partyType?: 'customer' | 'supplier' | null
  partyId?: string | null
  paidFromAccountId: string
  paidToAccountId: string
  paidAmount: number
  receivedAmount: number
  totalAllocatedAmount: number
  unallocatedAmount: number
  writeOffAmount: number
  references: Array<{
    referenceType: string
    referenceId: string
    referenceNumber?: string | null
    totalAmount: number
    outstandingAmount: number
    allocatedAmount: number
    paymentScheduleId?: string | null
  }>
  costCenterId?: string | null
  deductions: Array<{ accountId: string; costCenterId?: string | null; amount: number; description?: string | null }>
}
async function getPaymentAccountingConfig(tenantId: string): Promise<AccountingConfig | null> {
  const { data, error } = await supabase.from('business_suite_accounting_settings')
    .select('default_receivable_account_id,default_payable_account_id,default_cash_account_id,default_bank_account_id,default_write_off_account_id,default_advance_received_account_id,default_advance_paid_account_id,current_fiscal_year_id')
    .eq('tenant_id', tenantId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return {
    defaultReceivableAccountId: data.default_receivable_account_id,
    defaultPayableAccountId: data.default_payable_account_id,
    defaultCashAccountId: data.default_cash_account_id,
    defaultBankAccountId: data.default_bank_account_id,
    defaultWriteOffAccountId: data.default_write_off_account_id,
    defaultAdvanceReceivedAccountId: data.default_advance_received_account_id,
    defaultAdvancePaidAccountId: data.default_advance_paid_account_id,
    currentFiscalYearId: data.current_fiscal_year_id,
  }
}

/** Posts the same receive/pay/internal-transfer debit-credit pattern as the source ERP. */
export async function postPaymentEntryToGL(data: PaymentEntryData): Promise<string[]> {
  const config = await getPaymentAccountingConfig(data.tenantId)
  const entries: GLEntryInput[] = []
  if (data.paymentType === 'receive') {
    entries.push({ accountId: data.paidToAccountId, debit: data.receivedAmount, costCenterId: data.costCenterId || null, remarks: `Payment received - ${data.entryNumber}` })
    for (const ref of data.references) entries.push({
      accountId: data.paidFromAccountId, credit: ref.allocatedAmount, partyType: data.partyType || null,
      partyId: data.partyId || null, costCenterId: data.costCenterId || null,
      againstVoucherType: ref.referenceType, againstVoucherId: ref.referenceId,
      remarks: `Payment against ${ref.referenceNumber || ref.referenceType}`,
    })
    if (data.unallocatedAmount > 0) entries.push({
      accountId: data.paidFromAccountId, credit: data.unallocatedAmount, partyType: data.partyType || null,
      partyId: data.partyId || null, costCenterId: data.costCenterId || null, remarks: 'Advance payment (unallocated)',
    })
  } else if (data.paymentType === 'pay') {
    for (const ref of data.references) entries.push({
      accountId: data.paidToAccountId, debit: ref.allocatedAmount, partyType: data.partyType || null,
      partyId: data.partyId || null, costCenterId: data.costCenterId || null,
      againstVoucherType: ref.referenceType, againstVoucherId: ref.referenceId,
      remarks: `Payment against ${ref.referenceNumber || ref.referenceType}`,
    })
    if (data.unallocatedAmount > 0) entries.push({
      accountId: data.paidToAccountId, debit: data.unallocatedAmount, partyType: data.partyType || null,
      partyId: data.partyId || null, costCenterId: data.costCenterId || null, remarks: 'Advance payment (unallocated)',
    })
    entries.push({ accountId: data.paidFromAccountId, credit: data.paidAmount, costCenterId: data.costCenterId || null, remarks: `Payment made - ${data.entryNumber}` })
  } else {
    entries.push(
      { accountId: data.paidToAccountId, debit: data.receivedAmount, costCenterId: data.costCenterId || null, remarks: `Internal transfer in - ${data.entryNumber}` },
      { accountId: data.paidFromAccountId, credit: data.paidAmount, costCenterId: data.costCenterId || null, remarks: `Internal transfer out - ${data.entryNumber}` },
    )
  }
  for (const deduction of data.deductions) entries.push({
    accountId: deduction.accountId,
    debit: deduction.amount > 0 ? Math.round(deduction.amount * 100) / 100 : 0,
    credit: deduction.amount < 0 ? Math.round(Math.abs(deduction.amount) * 100) / 100 : 0,
    costCenterId: deduction.costCenterId || null, remarks: deduction.description || 'Payment deduction',
  })
  const debit = entries.reduce((sum, entry) => sum + (entry.debit || 0), 0)
  const credit = entries.reduce((sum, entry) => sum + (entry.credit || 0), 0)
  const difference = Math.round((debit - credit) * 100) / 100
  if (difference !== 0) throw new Error(`Payment entry GL imbalance: debits=${debit}, credits=${credit}, diff=${difference}`)
  return createGLEntries({
    tenantId: data.tenantId, postingDate: data.postingDate, voucherType: 'payment_entry',
    voucherId: data.id, voucherNumber: data.entryNumber,
    fiscalYearId: config?.currentFiscalYearId || null, entries,
  })
}

/** Updates invoice and instalment balances through a tenant-checked database function. */
export async function updateInvoiceOutstanding(tenantId: string, references: PaymentEntryData['references']): Promise<void> {
  const { error } = await supabase.rpc('business_suite_update_invoice_outstanding', {
    p_tenant_id: tenantId,
    p_references: references.map(ref => ({
      referenceType: ref.referenceType, referenceId: ref.referenceId,
      allocatedAmount: ref.allocatedAmount, paymentScheduleId: ref.paymentScheduleId ?? null,
    })),
  })
  if (error) throw new Error(error.message)
}

/** Adds receivable/payable sub-ledger movements, preserving negative = settlement semantics. */
export async function createPaymentLedgerEntries(data: PaymentEntryData, config: AccountingConfig | null): Promise<void> {
  const { error } = await supabase.rpc('business_suite_create_payment_ledger_entries', {
    p_tenant_id: data.tenantId,
    p_data: data,
    p_config: config ? {
      defaultReceivableAccountId: config.defaultReceivableAccountId,
      defaultPayableAccountId: config.defaultPayableAccountId,
    } : {},
  })
  if (error) throw new Error(error.message)
}

export function calculatePaymentSchedule(invoiceDate: string, total: number, templateItems: Array<{
  paymentTermId: string; invoicePortion: number; dueDateBasedOn: string; creditDays: number
  discountType?: string | null; discount?: number | null; discountValidityDays?: number | null
}>): Array<{
  paymentTermId: string; dueDate: string; invoicePortion: number; paymentAmount: number; outstanding: number
  discountType: string | null; discount: number | null; discountDate: string | null
}> {
  const baseDate = new Date(invoiceDate)
  return templateItems.map(item => {
    let dueDate: Date
    switch (item.dueDateBasedOn) {
      case 'days_after_invoice':
        dueDate = new Date(baseDate); dueDate.setDate(dueDate.getDate() + item.creditDays); break
      case 'days_after_month_end':
        dueDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0)
        dueDate.setDate(dueDate.getDate() + item.creditDays); break
      case 'months_after_month_end':
        dueDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1 + item.creditDays, 0); break
      default:
        dueDate = new Date(baseDate); dueDate.setDate(dueDate.getDate() + item.creditDays)
    }
    const paymentAmount = Math.round((total * item.invoicePortion / 100) * 100) / 100
    let discountDate: string | null = null
    if (item.discountValidityDays && item.discountValidityDays > 0) {
      const date = new Date(baseDate); date.setDate(date.getDate() + item.discountValidityDays)
      discountDate = date.toISOString().split('T')[0]
    }
    return {
      paymentTermId: item.paymentTermId, dueDate: dueDate.toISOString().split('T')[0],
      invoicePortion: item.invoicePortion, paymentAmount, outstanding: paymentAmount,
      discountType: item.discountType || null, discount: item.discount || null, discountDate,
    }
  })
}

export async function generateEntryNumber(tenantId: string): Promise<string> {
  const { data, error } = await supabase.rpc('business_suite_generate_payment_entry_number', { p_tenant_id: tenantId })
  if (error) throw new Error(error.message)
  return String(data)
}
