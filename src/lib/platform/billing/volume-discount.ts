export interface VolumeTier { min: number; max: number | null; percent: number }
export interface VolumeDiscountResult {
  companyCount: number; discountPercent: number; subtotal: number; discountAmount: number; total: number
}

export const DEFAULT_VOLUME_TIERS: VolumeTier[] = [
  { min: 2, max: 5, percent: 15 },
  { min: 6, max: 10, percent: 25 },
  { min: 11, max: null, percent: 30 },
]

function validTiers(tiers: VolumeTier[]): VolumeTier[] {
  return tiers.filter(t => Number.isInteger(t.min) && t.min >= 2 &&
    (t.max === null || (Number.isInteger(t.max) && t.max >= t.min)) &&
    Number.isFinite(t.percent) && t.percent >= 0 && t.percent <= 100)
    .sort((a, b) => b.min - a.min)
}

export function getVolumeDiscountPercent(companyCount: number, tiers: VolumeTier[] = DEFAULT_VOLUME_TIERS): number {
  if (!Number.isInteger(companyCount) || companyCount < 1) return 0
  const tier = validTiers(tiers).find(t => companyCount >= t.min && (t.max === null || companyCount <= t.max))
  return tier?.percent ?? 0
}

export function calculateVolumeDiscount(companies: Array<{ planPrice: number }>, tiers: VolumeTier[] = DEFAULT_VOLUME_TIERS): VolumeDiscountResult {
  if (companies.some(c => !Number.isFinite(c.planPrice) || c.planPrice < 0)) throw new Error('Company plan prices must be non-negative amounts.')
  const companyCount = companies.length
  const subtotal = companies.reduce((sum, c) => sum + c.planPrice, 0)
  const discountPercent = getVolumeDiscountPercent(companyCount, tiers)
  const discountAmount = Math.round(subtotal * (discountPercent / 100) * 100) / 100
  return { companyCount, discountPercent, subtotal, discountAmount, total: Math.round((subtotal - discountAmount) * 100) / 100 }
}

export function getVolumeDiscountLabel(companyCount: number, tiers?: VolumeTier[]): string {
  const percent = getVolumeDiscountPercent(companyCount, tiers)
  return percent ? `${percent}% multi-tenant discount (${companyCount} tenants)` : 'No multi-tenant discount'
}

export function getNextDiscountTier(companyCount: number, tiers: VolumeTier[] = DEFAULT_VOLUME_TIERS): { companiesNeeded: number; nextDiscount: number } | null {
  const next = validTiers(tiers).filter(t => t.min > companyCount).sort((a, b) => a.min - b.min)[0]
  return next ? { companiesNeeded: next.min - companyCount, nextDiscount: next.percent } : null
}
