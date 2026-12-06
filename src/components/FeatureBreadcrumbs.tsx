import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { loadLendingWorkspaceIdentity } from '../features/money-lending/shared/services/institutionService'

const featureLabels: Record<string, string> = {
  'money-lending': 'Money Lending',
  'hospital-management-system': 'Hospital Management System',
  'school-management-system': 'School Management System',
  'social-publisher': 'Social Publisher',
}
const pageLabels: Record<string, string> = {
  register: 'Registration',
  login: 'Sign In',
  workspace: 'Workspace',
  apply: 'Apply for Access',
  admin: 'Administration',
  platform: 'Platform Administration',
}
const descriptions: Record<string, string> = {
  'money-lending': 'Manage lending institutions, borrower records, loan applications, approvals, disbursements and repayments with Grobaltech.',
  'hospital-management-system': 'A connected hospital management platform for patient administration, clinical workflows, diagnostics and hospital operations.',
  'school-management-system': 'A connected school management platform for school registration, administration and school websites.',
  'social-publisher': 'Plan and manage social media publishing for your organisation with Grobaltech Social Publisher.',
}
function canonicalPath(path: string) {
  if (path === '/money-lending' || path.startsWith('/money-lending/')) return path.replace('/money-lending', '/features/money-lending')
  if (path === '/social-publisher' || path.startsWith('/social-publisher/')) return path.replace('/social-publisher', '/features/social-publisher')
  return path
}
function labelFor(segment: string) {
  return pageLabels[segment] || segment.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}
export default function FeatureBreadcrumbs() {
  const location = useLocation()
  const [companyName, setCompanyName] = useState('')
  const path = canonicalPath(location.pathname).replace(/\/+$/, '') || '/'
  const parts = path.split('/').filter(Boolean)
  const featureSlug = parts[0] === 'features' ? parts[1] : undefined
  const featureName = featureSlug ? featureLabels[featureSlug] : undefined
  const pageName = featureName && parts.length > 2 ? labelFor(parts[2]) : undefined
  useEffect(() => {
    if (featureSlug !== 'money-lending' || parts[2] !== 'workspace') { setCompanyName(''); return }
    let active = true
    void loadLendingWorkspaceIdentity().then(identity => {
      if (active) setCompanyName(identity.institution?.name || '')
    }).catch(() => { if (active) setCompanyName('') })
    return () => { active = false }
  }, [featureSlug, path])
  const title = featureName
    ? (pageName ? pageName + ' | ' + featureName : featureName) + ' | Grobaltech Technologies'
    : 'Features | Grobaltech Technologies'
  const description = featureSlug ? descriptions[featureSlug] || 'Explore Grobaltech Technologies digital platforms.' : 'Explore the digital platforms and services available from Grobaltech Technologies.'
  useEffect(() => {
    document.title = title
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = description
    const canonicalUrl = window.location.origin + (path.endsWith('/') ? path : path + '/')
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = canonicalUrl
    const crumbs = [{ name: 'Home', item: window.location.origin + '/' }]
    if (parts[0] === 'features') {
      crumbs.push({ name: 'Features', item: window.location.origin + '/features/' })
      if (featureName && featureSlug) crumbs.push({ name: featureName, item: window.location.origin + '/features/' + featureSlug + '/' })
      if (companyName && pageName === 'Workspace') crumbs.push({ name: companyName, item: canonicalUrl })
      if (pageName) crumbs.push({ name: pageName, item: canonicalUrl })
    }
    let schema = document.getElementById('feature-breadcrumb-schema')
    if (!schema) {
      schema = document.createElement('script')
      schema.id = 'feature-breadcrumb-schema'
      schema.setAttribute('type', 'application/ld+json')
      document.head.appendChild(schema)
    }
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.item })),
    })
    return () => { document.getElementById('feature-breadcrumb-schema')?.remove() }
  }, [title, description, path, featureSlug, featureName, pageName, companyName, parts.join('/')])
  const items = [{ label: 'Home', to: '/' }]
  if (parts[0] === 'features') {
    items.push({ label: 'Features', to: '/features/' })
    if (featureName && featureSlug) items.push({ label: featureName, to: '/features/' + featureSlug + '/' })
    if (companyName && pageName === 'Workspace') items.push({ label: companyName, to: path })
    if (pageName) items.push({ label: pageName, to: path })
  }
  return (
    <nav aria-label="Breadcrumb" className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-xs sm:px-6 lg:px-8">
        {items.map((item, index) => (
          <span key={item.to + item.label} className="inline-flex min-w-0 max-w-full items-center gap-2">
            {index > 0 && <span aria-hidden="true" className="text-primary-300">/</span>}
            {index === items.length - 1
              ? <span aria-current="page" className="font-semibold text-slate-700">{item.label}</span>
              : <Link to={item.to} className="font-medium text-primary-600 transition hover:text-primary-800">{item.label}</Link>}
          </span>
        ))}
      </div>
    </nav>
  )
}
