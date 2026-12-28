import { supabase } from './supabase'

export type SiteSearchEntry = { title: string; description: string; url: string; keywords: string; category: string }

export const siteSearchIndex: SiteSearchEntry[] = [
  { title: 'Home', description: 'Grobaltech Technologies — digital solutions, software and technology services.', url: '/', keywords: 'grobaltech technology digital solutions software company', category: 'Pages' },
  { title: 'About Grobaltech', description: 'Learn about our company, mission, approach and technology team.', url: '/#about', keywords: 'about company who we are mission vision team', category: 'Company' },
  { title: 'Our Services', description: 'Explore the technology and digital services offered by Grobaltech.', url: '/#services', keywords: 'services software development web design apps digital transformation', category: 'Services' },
  { title: 'Projects', description: 'Explore selected projects and solutions delivered by Grobaltech.', url: '/#projects', keywords: 'projects portfolio work case studies', category: 'Company' },
  { title: 'Contact Grobaltech', description: 'Get in touch with our team for enquiries, support and consultations.', url: '/contact', keywords: 'contact email phone whatsapp location enquiry support', category: 'Pages' },
  { title: 'Pricing', description: 'Explore Grobaltech platform packages and request a tailored quotation.', url: '/pricing', keywords: 'pricing plans subscriptions cost quotation quote packages fees', category: 'Pages' },
  { title: 'Features', description: 'Browse Grobaltech technology platforms and software solutions.', url: '/features', keywords: 'features software applications solutions platforms', category: 'Platforms' },
  { title: 'School Management System', description: 'School administration, admissions, academic records, results, parent and student portals, and school websites.', url: '/features/school-management-system/', keywords: 'school education student teacher parent admissions attendance marks exams results report cards timetable academic year fees school website', category: 'Platforms' },
  { title: 'School Registration', description: 'Register a school to use Grobaltech School Management System.', url: '/features/school-management-system/register', keywords: 'register school signup application onboarding', category: 'Platforms' },
  { title: 'Business Suite', description: 'Connected business operations including POS, inventory, purchases, sales, customers, suppliers, accounting and HR.', url: '/features/business-suite/', keywords: 'business retail supermarket shop restaurant pos point of sale inventory stock sales purchases suppliers customers accounting payroll hr reports', category: 'Platforms' },
  { title: 'Business Suite Application', description: 'Apply for a Grobaltech Business Suite workspace.', url: '/features/business-suite/apply', keywords: 'business suite apply application workspace account', category: 'Platforms' },
  { title: 'Money Lending', description: 'Manage borrowers, loan applications, approvals, disbursements, repayments and portfolio operations.', url: '/features/money-lending/', keywords: 'money lending loans lender borrower credit loan applications repayments collections disbursements finance', category: 'Platforms' },
  { title: 'Hospital Management System', description: 'Connected hospital administration, patient records and healthcare operations.', url: '/features/hospital-management-system/', keywords: 'hospital healthcare clinic patient medical records appointments clinical pharmacy laboratory', category: 'Platforms' },
  { title: 'Hospital Application', description: 'Apply for a Grobaltech Hospital Management workspace.', url: '/features/hospital-management-system/apply', keywords: 'hospital apply application registration workspace', category: 'Platforms' },
  { title: 'Social Publisher', description: 'Plan, organise and manage social media content and publishing workflows.', url: '/features/social-publisher/', keywords: 'social media publisher content marketing posts schedule publishing facebook instagram', category: 'Platforms' },
  { title: 'Shop', description: 'Browse Grobaltech merchandise and digital products.', url: '/products', keywords: 'shop store products merchandise buy catalogue', category: 'Shop' },
  { title: 'My Grobaltech Account', description: 'Manage your Grobaltech account and professional profile.', url: '/my-account', keywords: 'account profile sign in registration user', category: 'Access' },
  { title: 'Sign In', description: 'Sign in to your Grobaltech account.', url: '/account/login', keywords: 'login log in sign in authentication', category: 'Access' },
  { title: 'Create Account', description: 'Create a Grobaltech account.', url: '/account/register', keywords: 'register create account sign up', category: 'Access' },
]

const plainText = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return ''
  if (Array.isArray(value)) return value.map(plainText).filter(Boolean).join(' ')
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !/url|image|src|href|id|uuid|asset|media/i.test(key))
      .map(([, child]) => plainText(child)).filter(Boolean).join(' ')
  }
  return ''
}

export async function loadDynamicSiteSearchIndex(): Promise<SiteSearchEntry[]> {
  const entries: SiteSearchEntry[] = []
  const [schoolsResult, pagesResult, profilesResult] = await Promise.all([
    supabase.from('schools').select('id,name,slug').eq('status', 'active').is('deleted_at', null).limit(1500),
    supabase.from('school_website_pages').select('school_id,published_title,published_slug,published_content').eq('status', 'published').limit(5000),
    supabase.from('grobaltech_public_profiles').select('public_slug,display_name,professional_title,occupation,biography').limit(1500),
  ])

  const schools = schoolsResult.data || []
  const schoolById = new Map(schools.map(school => [school.id, school]))
  for (const school of schools) {
    entries.push({
      title: school.name,
      description: `Official school website and published information for ${school.name}.`,
      url: `/features/schools/${school.slug}`,
      keywords: `school education admissions academics ${school.name}`,
      category: 'School websites',
    })
  }
  for (const page of pagesResult.data || []) {
    const school = schoolById.get(page.school_id)
    if (!school || !page.published_slug) continue
    const content = plainText(page.published_content).slice(0, 5000)
    entries.push({
      title: page.published_title || page.published_slug,
      description: content.slice(0, 240) || `Published page from ${school.name}.`,
      url: `/features/schools/${school.slug}/${page.published_slug}`,
      keywords: `${school.name} ${content}`,
      category: `School website · ${school.name}`,
    })
  }
  for (const profile of profilesResult.data || []) {
    if (!profile.public_slug) continue
    entries.push({
      title: profile.display_name || profile.professional_title || 'Professional profile',
      description: [profile.professional_title, profile.occupation, profile.biography].filter(Boolean).join(' · ').slice(0, 260),
      url: `/professionals/${profile.public_slug}`,
      keywords: [profile.display_name, profile.professional_title, profile.occupation, profile.biography].filter(Boolean).join(' '),
      category: 'Professional profiles',
    })
  }
  return entries
}

export function searchSiteIndex(query: string, dynamicEntries: SiteSearchEntry[] = []): SiteSearchEntry[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const unique = new Map<string, SiteSearchEntry>()
  for (const entry of [...siteSearchIndex, ...dynamicEntries]) unique.set(entry.url, entry)
  return [...unique.values()].map(entry => {
    const title = entry.title.toLowerCase()
    const text = (entry.title + ' ' + entry.description + ' ' + entry.keywords + ' ' + entry.category).toLowerCase()
    const score = terms.reduce((total, term) => total + (title.includes(term) ? 5 : 0) + (text.includes(term) ? 1 : 0), 0)
    return { entry, score }
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 30).map(item => item.entry)
}
