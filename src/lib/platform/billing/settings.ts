import { supabase } from '../../supabase'
import { DEFAULT_VOLUME_TIERS, type VolumeTier } from './volume-discount'

const CACHE_TTL = 5 * 60 * 1000
const cache = new Map<string, { value: unknown; expiresAt: number }>()

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value as T
  const { data, error } = await supabase.from('platform_settings').select('value').eq('key', key).maybeSingle()
  if (error) return fallback
  const value = (data?.value as T | null) ?? fallback
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL })
  return value
}

export function invalidateSettingsCache(key?: string): void {
  if (key) cache.delete(key)
  else cache.clear()
}

export async function getVolumeDiscountTiers(): Promise<VolumeTier[]> {
  const config = await getSetting<{ tiers?: VolumeTier[] }>('volume_discounts', {})
  return Array.isArray(config.tiers) ? config.tiers : DEFAULT_VOLUME_TIERS
}

export async function getVolumeDiscountPercentAsync(tenantCount: number): Promise<number> {
  const { getVolumeDiscountPercent } = await import('./volume-discount')
  return getVolumeDiscountPercent(tenantCount, await getVolumeDiscountTiers())
}

export interface ContactInfo {
  email: string; phone: string; whatsapp: string; address: string; companyName: string; businessHours: string
}
const DEFAULT_CONTACT_INFO: ContactInfo = {
  email: 'grobaltechtechnologies@gmail.com',
  phone: '+256707836076',
  whatsapp: '+2556707836076',
  address: 'Uganda',
  companyName: 'Grobaltech Technologies',
  businessHours: 'Monday–Friday, business hours',
}

export async function getContactInfo(): Promise<ContactInfo> {
  const fallback = DEFAULT_CONTACT_INFO
  const cached = cache.get('platform_contact_profile')
  if (cached && cached.expiresAt > Date.now()) return cached.value as ContactInfo
  const { data, error } = await supabase.from('platform_profile')
    .select('legal_name,trading_name,email,phone,address,country')
    .eq('id', true).maybeSingle()
  if (error || !data) return fallback
  const value: ContactInfo = {
    email: data.email || fallback.email, phone: data.phone || fallback.phone,
    whatsapp: await getSetting<{ whatsapp?: string }>('platform_contact', {}).then(x => x.whatsapp || fallback.whatsapp),
    address: data.address || data.country || fallback.address,
    companyName: data.trading_name || data.legal_name || fallback.companyName,
    businessHours: await getSetting<{ businessHours?: string }>('platform_contact', {}).then(x => x.businessHours || fallback.businessHours),
  }
  cache.set('platform_contact_profile', { value, expiresAt: Date.now() + CACHE_TTL })
  return value
}

export interface SeasonalOffer {
  enabled: boolean; title: string; description: string; discountPercent: number
  validUntil: string; badgeText: string; applicableFeatures: string[]
  showOnLanding: boolean; showOnPricing: boolean
}
const DEFAULT_SEASONAL_OFFER: SeasonalOffer = {
  enabled: false, title: '', description: '', discountPercent: 0, validUntil: '',
  badgeText: '', applicableFeatures: [], showOnLanding: false, showOnPricing: false,
}
export function getSeasonalOffer(): Promise<SeasonalOffer> {
  return getSetting('seasonal_offer', DEFAULT_SEASONAL_OFFER)
}
