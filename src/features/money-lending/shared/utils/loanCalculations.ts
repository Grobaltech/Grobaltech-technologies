export type LendingInterestMethod = 'flat' | 'reducing_balance' | 'fixed_fee'
export type LendingFrequency = 'bullet' | 'daily' | 'weekly' | 'biweekly' | 'monthly'

export function getLendingInstallmentCount(frequency: LendingFrequency | string, termDays: number): number {
  if (!Number.isFinite(termDays) || termDays <= 0) throw new Error('Loan term must be greater than zero.')
  switch (frequency) {
    case 'daily': return Math.max(1, Math.ceil(termDays))
    case 'weekly': return Math.max(1, Math.ceil(termDays / 7))
    case 'biweekly': return Math.max(1, Math.ceil(termDays / 14))
    case 'monthly': return Math.max(1, Math.ceil(termDays / 30))
    default: return 1
  }
}

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

/** Rate is explicitly defined by the product UI as a percentage for the whole loan term.
 * Fixed-fee products interpret the configured value as a currency amount, not a percentage.
 */
export function calculateLoanInterest(input: {
  principal: number
  rate: number
  method: LendingInterestMethod | string
  frequency: LendingFrequency | string
  termDays: number
}): number {
  const { principal, rate, method, frequency, termDays } = input
  if (!Number.isFinite(principal) || principal <= 0) throw new Error('Principal must be greater than zero.')
  if (!Number.isFinite(rate) || rate < 0) throw new Error('Interest rate or fee cannot be negative.')
  const count = getLendingInstallmentCount(frequency, termDays)
  if (method === 'fixed_fee') return cents(rate)
  if (method === 'flat') return cents(principal * rate / 100)
  if (method === 'reducing_balance') {
    const periodicRate = rate / 100 / count
    const principalEach = cents(principal / count)
    let remaining = principal
    let total = 0
    for (let i = 1; i <= count; i += 1) {
      const principalDue = i === count ? remaining : Math.min(remaining, principalEach)
      total += cents(remaining * periodicRate)
      remaining = cents(remaining - principalDue)
    }
    return cents(total)
  }
  throw new Error('Unsupported loan interest method.')
}
