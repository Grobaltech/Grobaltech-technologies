import type { PlatformBillingInterval } from './pricing'

const DAY_MS = 86_400_000
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

export interface ProrationInput {
  currentPlanPrice: number
  newPlanPrice: number
  currentPeriodStart: Date
  currentPeriodEnd: Date
  changeDate?: Date
}

export interface ProrationResult {
  daysRemaining: number
  totalDaysInPeriod: number
  creditAmount: number
  newPlanCost: number
  amountDue: number
  isUpgrade: boolean
}

export function calculateProration(options: ProrationInput): ProrationResult {
  const start = new Date(options.currentPeriodStart)
  const end = new Date(options.currentPeriodEnd)
  const changeDate = new Date(options.changeDate ?? new Date())
  if (![start, end, changeDate].every(date => Number.isFinite(date.getTime())) || end <= start) {
    throw new Error('A valid subscription billing period is required.')
  }
  if (![options.currentPlanPrice, options.newPlanPrice].every(price => Number.isFinite(price) && price >= 0)) {
    throw new Error('Plan prices must be valid non-negative amounts.')
  }
  const totalDaysInPeriod = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / DAY_MS))
  const daysRemaining = Math.min(totalDaysInPeriod, Math.max(0, Math.ceil((end.getTime() - changeDate.getTime()) / DAY_MS)))
  const creditAmount = roundMoney(options.currentPlanPrice / totalDaysInPeriod * daysRemaining)
  const newPlanCost = roundMoney(options.newPlanPrice / totalDaysInPeriod * daysRemaining)
  return {
    daysRemaining, totalDaysInPeriod, creditAmount, newPlanCost,
    amountDue: roundMoney(newPlanCost - creditAmount),
    isUpgrade: options.newPlanPrice > options.currentPlanPrice,
  }
}

export function getPriceForCycle(prices: Partial<Record<PlatformBillingInterval, number>>, interval: PlatformBillingInterval): number {
  const price = prices[interval]
  if (price === undefined || !Number.isFinite(price) || price < 0) throw new Error(`No valid price is configured for the ${interval} billing interval.`)
  return price
}

export function getNextPeriodDates(startDate: Date, interval: PlatformBillingInterval): { periodStart: Date; periodEnd: Date | null } {
  const periodStart = new Date(startDate)
  if (!Number.isFinite(periodStart.getTime())) throw new Error('A valid billing start date is required.')
  const periodEnd = new Date(periodStart)
  if (interval === 'one_time') return { periodStart, periodEnd: null }
  if (interval === 'monthly') periodEnd.setMonth(periodEnd.getMonth() + 1)
  if (interval === 'quarterly') periodEnd.setMonth(periodEnd.getMonth() + 3)
  if (interval === 'annually') periodEnd.setFullYear(periodEnd.getFullYear() + 1)
  return { periodStart, periodEnd }
}

export function describeProration(options: {
  currentPlanName: string; newPlanName: string; currentBillingCycle: PlatformBillingInterval
  newBillingCycle: PlatformBillingInterval; daysRemaining: number; totalDaysInPeriod: number
  creditAmount: number; newPlanCost: number; amountDue: number; isUpgrade: boolean
}): { summary: string; details: string[] } {
  const action = options.isUpgrade ? 'Upgrade' : 'Plan change'
  const details = [
    `${action} from ${options.currentPlanName} to ${options.newPlanName}`,
    ...(options.currentBillingCycle !== options.newBillingCycle ? [`Billing interval changes from ${options.currentBillingCycle} to ${options.newBillingCycle}`] : []),
    `${options.totalDaysInPeriod - options.daysRemaining} days used; ${options.daysRemaining} days remaining`,
    `Unused-time credit: ${options.creditAmount.toFixed(2)}`,
    `New-plan cost for remaining time: ${options.newPlanCost.toFixed(2)}`,
  ]
  const summary = options.amountDue > 0
    ? `${action}: ${options.amountDue.toFixed(2)} is due.`
    : options.amountDue < 0
      ? `${action}: ${Math.abs(options.amountDue).toFixed(2)} should be credited.`
      : `${action}: no additional payment is due.`
  return { summary, details }
}
