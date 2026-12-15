import type { CSSProperties } from 'react'

export type LendingBranding = {
  logo_url: string | null
  logo_path: string | null
  primary_color: string
  secondary_color: string
  accent_color: string
  font_family: string
  corner_style: 'rounded' | 'soft' | 'square'
}

export const DEFAULT_LENDING_BRANDING: LendingBranding = {
  logo_url: null,
  logo_path: null,
  primary_color: '#2563EB',
  secondary_color: '#0F172A',
  accent_color: '#F59E0B',
  font_family: 'Plus Jakarta Sans',
  corner_style: 'rounded',
}

export function buildLendingThemeStyle(brand: LendingBranding): CSSProperties {
  return {
    '--lending-primary': brand.primary_color,
    '--brand-primary': brand.primary_color,
    '--brand-secondary': brand.secondary_color,
    '--color-primary-500': brand.primary_color,
    '--color-primary-600': brand.primary_color,
    '--color-primary-700': brand.secondary_color,
    '--color-primary-100': brand.primary_color + '1A',
    '--lending-secondary': brand.secondary_color,
    '--lending-accent': brand.accent_color,
    '--lending-font-family': '"' + brand.font_family + '", ui-sans-serif, system-ui, sans-serif',
    '--lending-radius': brand.corner_style === 'square' ? '0.35rem' : brand.corner_style === 'soft' ? '0.8rem' : '1rem',
  } as CSSProperties
}
