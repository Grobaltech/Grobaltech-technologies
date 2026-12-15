import { supabase } from '../../../../lib/supabase'

export interface GLEntryInput {
  accountId: string
  debit?: number
  credit?: number
  partyType?: 'customer' | 'supplier' | 'employee' | null
  partyId?: string | null
  costCenterId?: string | null
  againstVoucherType?: string | null
  againstVoucherId?: string | null
  remarks?: string | null
}
export interface GLPostingInput {
  tenantId: string
  postingDate: string
  voucherType: string
  voucherId: string
  voucherNumber?: string
  fiscalYearId?: string | null
  isOpening?: boolean
  skipFiscalYearValidation?: boolean
  entries: GLEntryInput[]
}
const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

export function validateDoubleEntry(entries: GLEntryInput[]): { valid: boolean; difference: number } {
  const debit = entries.reduce((sum, entry) => sum + Number(entry.debit || 0), 0)
  const credit = entries.reduce((sum, entry) => sum + Number(entry.credit || 0), 0)
  const difference = round2(debit - credit)
  return { valid: difference === 0, difference }
}

/** Posts a balanced voucher through a single tenant-checked PostgreSQL transaction. */
export async function createGLEntries(input: GLPostingInput): Promise<string[]> {
  if (!input.entries.length) throw new Error('At least one GL entry is required')
  const validation = validateDoubleEntry(input.entries)
  if (!validation.valid) throw new Error(`Double-entry validation failed: debits and credits differ by ${validation.difference}`)
  const { data, error } = await supabase.rpc('business_suite_create_gl_entries', {
    p_input: {
      tenantId: input.tenantId,
      postingDate: input.postingDate,
      voucherType: input.voucherType,
      voucherId: input.voucherId,
      voucherNumber: input.voucherNumber ?? null,
      fiscalYearId: input.fiscalYearId ?? null,
      isOpening: input.isOpening ?? false,
      skipFiscalYearValidation: input.skipFiscalYearValidation ?? false,
      entries: input.entries,
    },
  })
  if (error) throw new Error(error.message || 'Unable to post general ledger entries')
  return (data ?? []) as string[]
}

/** Reverses a voucher once by posting equal and opposite ledger lines. */
export async function reverseGLEntries(
  tenantId: string,
  voucherType: string,
  voucherId: string,
  reversalDate?: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('business_suite_gl_entries')
    .select('id,posting_date,account_id,debit,credit,party_type,party_id,cost_center_id,voucher_number,remarks,fiscal_year_id')
    .eq('tenant_id', tenantId)
    .eq('voucher_type', voucherType)
    .eq('voucher_id', voucherId)
  if (error) throw new Error(error.message)
  const rows = data ?? []
  const original = rows.filter(row => !row.remarks?.startsWith('Reversal:') && !row.voucher_number?.startsWith('REV-'))
  if (!original.length || rows.some(row => row.remarks?.startsWith('Reversal:') || row.voucher_number?.startsWith('REV-'))) return []
  return createGLEntries({
    tenantId,
    postingDate: reversalDate || original[0].posting_date,
    voucherType,
    voucherId,
    voucherNumber: original[0].voucher_number ? `REV-${original[0].voucher_number}` : undefined,
    fiscalYearId: original[0].fiscal_year_id,
    entries: original.map(row => ({
      accountId: row.account_id,
      debit: Number(row.credit),
      credit: Number(row.debit),
      partyType: row.party_type,
      partyId: row.party_id,
      costCenterId: row.cost_center_id,
      remarks: `Reversal: ${row.remarks || ''}`.trim(),
    })),
  })
}

export async function getAccountBalance(tenantId: string, accountId: string, asOfDate?: string): Promise<number> {
  const { data, error } = await supabase.rpc('business_suite_get_account_balance', {
    p_tenant_id: tenantId,
    p_account_id: accountId,
    p_as_of_date: asOfDate ?? null,
  })
  if (error) throw new Error(error.message)
  return Number(data ?? 0)
}
