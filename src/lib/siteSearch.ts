export type SiteSearchEntry = { title: string; description: string; url: string; keywords: string; category: string }

export const siteSearchIndex: SiteSearchEntry[] = [
  { title: 'Home', description: 'Grobaltech Technologies — digital solutions, software and technology services.', url: '/', keywords: 'grobaltech technology digital solutions software company', category: 'Pages' },
  { title: 'About Grobaltech', description: 'Learn about our company, mission, approach and technology team.', url: '/#about', keywords: 'about company who we are mission vision team', category: 'Company' },
  { title: 'Our Services', description: 'Explore the technology and digital services offered by Grobaltech.', url: '/#services', keywords: 'services software development web design apps digital transformation', category: 'Services' },
  { title: 'Projects', description: 'Explore selected projects and solutions delivered by Grobaltech.', url: '/#projects', keywords: 'projects portfolio work case studies', category: 'Company' },
  { title: 'Contact Grobaltech', description: 'Get in touch with our team for enquiries, support and consultations.', url: '/contact', keywords: 'contact email phone whatsapp location enquiry support', category: 'Pages' },
  { title: 'Pricing', description: 'Explore Grobaltech platform packages and request a tailored quotation.', url: '/pricing', keywords: 'pricing plans subscriptions cost quotation quote packages fees', category: 'Pages' },
  { title: 'School Management System', description: 'School administration, admissions, academic records, results, parent and student portals, and school websites.', url: '/features/school-management-system/', keywords: 'school education student teacher parent admissions attendance marks exams results report cards timetable academic year fees school website', category: 'Platforms' },
  { title: 'Business Suite', description: 'Connected business operations including POS, inventory, purchases, sales, customers, suppliers, accounting and HR.', url: '/features/business-suite/', keywords: 'business retail supermarket shop restaurant pos point of sale inventory stock sales purchases suppliers customers accounting payroll hr reports', category: 'Platforms' },
  { title: 'Money Lending', description: 'Manage borrowers, loan applications, approvals, disbursements, repayments and portfolio operations.', url: '/features/money-lending/', keywords: 'money lending loans lender borrower credit loan applications repayments collections disbursements finance', category: 'Platforms' },
  { title: 'Hospital Management System', description: 'Connected hospital administration, patient records and healthcare operations.', url: '/features/hospital-management-system/', keywords: 'hospital healthcare clinic patient medical records appointments clinical pharmacy laboratory', category: 'Platforms' },
  { title: 'Social Publisher', description: 'Plan, organise and manage social media content and publishing workflows.', url: '/features/social-publisher/', keywords: 'social media publisher content marketing posts schedule publishing facebook instagram', category: 'Platforms' },
  { title: 'Shop', description: 'Browse Grobaltech merchandise and digital products.', url: '/products', keywords: 'shop store products merchandise buy catalogue', category: 'Shop' },
  { title: 'School Registration', description: 'Register a school to use Grobaltech School Management System.', url: '/features/school-management-system/register', keywords: 'register school signup application onboarding', category: 'Platforms' },
  { title: 'School Platform Login', description: 'Access the school management platform.', url: '/features/school-management-system/login', keywords: 'school login sign in portal administrator teacher student parent', category: 'Access' },
  { title: 'Business Suite Application', description: 'Apply for a Grobaltech Business Suite workspace.', url: '/features/business-suite/apply', keywords: 'business suite apply application workspace account', category: 'Platforms' },
  { title: 'My Grobaltech Account', description: 'Manage your Grobaltech account and professional profile.', url: '/my-account', keywords: 'account profile sign in registration user', category: 'Access' },
  { title: 'Sign In', description: 'Sign in to your Grobaltech account.', url: '/account/login', keywords: 'login log in sign in authentication', category: 'Access' },
  { title: 'Create Account', description: 'Create a Grobaltech account.', url: '/account/register', keywords: 'register create account sign up', category: 'Access' },
]

export function searchSiteIndex(query: string): SiteSearchEntry[] {
  const terms = query.toLowerCase().trim().split(/\\s+/).filter(Boolean)
  if (!terms.length) return []
  return siteSearchIndex.map(entry => {
    const title = entry.title.toLowerCase()
    const text = (entry.title + ' ' + entry.description + ' ' + entry.keywords + ' ' + entry.category).toLowerCase()
    const score = terms.reduce((total, term) => total + (title.includes(term) ? 5 : 0) + (text.includes(term) ? 1 : 0), 0)
    return { entry, score }
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 12).map(item => item.entry)
}
