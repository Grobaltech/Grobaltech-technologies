import type { EfrisAdapterRegistration, EfrisAdapter } from './contract'
import type { EfrisProviderKey } from '../types/efris'

export const efrisProviders: EfrisAdapterRegistration[] = [
  {
    providerKey: 'ura_direct',
    label: 'Direct URA system-to-system',
    implementationReady: false,
    accreditationRequired: true,
    readinessNote: 'Awaiting URA interface pack, taxpayer device/certificate provisioning and UAT approval.',
  },
  {
    providerKey: 'accredited_provider',
    label: 'Accredited EFRIS provider',
    implementationReady: false,
    accreditationRequired: false,
    readinessNote: 'Provider adapter is enabled after the selected vendor is verified against URA’s current accreditation list and its API contract is approved.',
  },
]

export function getEfrisAdapter(_providerKey: EfrisProviderKey): EfrisAdapter | null {
  // No provider is allowed to transmit fiscal documents until its implementation
  // passes protocol tests and the tenant completes the required authorisation.
  return null
}
