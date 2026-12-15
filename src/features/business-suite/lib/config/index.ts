/**
 * Business Suite application configuration.
 *
 * Values are defaults only. Tenant-specific settings should override currency
 * and refresh behavior at the feature/service boundary rather than mutating
 * these shared constants.
 */

// Polling intervals (milliseconds)
export const POLLING_INTERVALS = {
  DEFAULT: 10_000,
  SLOW: 30_000,
  FAST: 5_000,
} as const

export interface CurrencyConfig {
  code: string
  symbol: string
  locale: string
}

/**
 * Preserved from the source Smart ERP application for compatibility.
 * New tenant workspaces should load their configured currency and pass it to
 * the formatting helpers instead of assuming USD.
 */
export const DEFAULT_CURRENCY: Readonly<CurrencyConfig> = {
  code: 'USD',
  symbol: '$',
  locale: 'en-US',
}

function toFiniteAmount(amount: number | string): number | null {
  const parsed = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * @deprecated Prefer the shared currency formatter once tenant currency
 * settings are wired into the Business Suite presentation layer.
 */
export function formatCurrencyConfig(
  amount: number | string,
  currency: CurrencyConfig = DEFAULT_CURRENCY,
): string {
  const value = toFiniteAmount(amount)
  if (value === null) return `${currency.code} 0.00`

  return `${currency.code} ${value.toLocaleString(currency.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/** Format an amount without the currency code. */
export function formatCurrencyShort(
  amount: number | string,
  currency: CurrencyConfig = DEFAULT_CURRENCY,
): string {
  const value = toFiniteAmount(amount)
  if (value === null) return '0.00'

  return value.toLocaleString(currency.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** Return the default currency code; tenant settings take precedence in UI. */
export function getCurrencyCode(): string {
  return DEFAULT_CURRENCY.code
}
