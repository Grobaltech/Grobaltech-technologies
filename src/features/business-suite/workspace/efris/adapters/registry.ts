import type { EfrisAdapterRegistration,EfrisAdapter } from './contract'
import type { EfrisProviderKey } from '../types/efris'
export const efrisProviders:EfrisAdapterRegistration[]=[
 {providerKey:'ura_direct',label:'Direct URA system-to-system',implementationReady:false,accreditationRequired:false,readinessNote:'Preferred route. Awaiting URA system-to-system interface pack, taxpayer device/certificate provisioning and UAT. URA must confirm any software-integrator accreditation requirement for Grobaltech.'},
 {providerKey:'accredited_provider',label:'Accredited EFRIS provider',implementationReady:false,accreditationRequired:true,readinessNote:'Use only after the vendor appears on URA’s current accredited integrator list and its API contract, security controls and tenant credential model are verified.'},
]
export function getEfrisAdapter(_providerKey:EfrisProviderKey):EfrisAdapter|null{
 // No provider transmits fiscal documents until its implementation passes
 // protocol tests and the taxpayer completes URA authorisation.
 return null
}
