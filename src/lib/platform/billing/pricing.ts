/**
 * Platform-wide subscription pricing.
 * Prices are locked on each subscription so later plan edits do not
 * retroactively change existing customer contracts.
 */
export type PlatformBillingInterval = 'monthly' | 'quarterly' | 'annually' | 'one_time'

export interface LockedSubscriptionPrices {
  subscribedAmount?: number | string | null
  subscribedCurrency?: string | null
}

export interface CurrentPlanPrice {
  amount: number | string
  currencyCode: string
}

export function getSubscriptionPrice(
  subscription: LockedSubscriptionPrices,
  plan: CurrentPlanPrice,
): number {
  const locked = subscription.subscribedAmount
  const amount = locked !== null && locked !== undefined && locked !== ''
    ? Number(locked)
    : Number(plan.amount)
  if (!Number.isFinite(amount) || amount < 0) throw new Error('Subscription price is invalid.')
  return amount
}

export function isGrandfathered(
  subscription: LockedSubscriptionPrices,
  plan: CurrentPlanPrice,
): boolean {
  if (subscription.subscribedAmount === null || subscription.subscribedAmount === undefined || subscription.subscribedAmount === '') return false
  return Number(subscription.subscribedAmount) !== Number(plan.amount)
}

export function assertPlanSupportsFeature(planFeatureKey: string | null | undefined, tenantFeatureKey: string): void {
  if (planFeatureKey && planFeatureKey !== tenantFeatureKey) {
    throw new Error('This subscription plan is not available for the selected Grobaltech feature.')
  }
}
