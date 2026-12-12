import { Link, NavLink } from 'react-router-dom'
import { Phone, Menu, X, Search, ChevronDown, GraduationCap, Share2, CircleDollarSign, HeartPulse, UserRound, LogOut, LayoutDashboard, UserPlus, ExternalLink, Sun, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/#services', label: 'Services' },
  { to: '/#about', label: 'About' },
  { to: '/products', label: 'Shop' },
  { to: '/#projects', label: 'Projects' },
  { to: '/contact', label: 'Contact' },
]

const schoolProjects = [
  { slug: 'grobaltech-nursery-primary-school', label: 'Grobaltech Nursery and Primary School', description: 'Demo nursery and primary school' },
  { slug: 'st-gonzaga', label: 'St. Gonzaga School High-school Bushenyi', description: 'Secondary school project · Bushenyi' },
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const [drawerClosing, setDrawerClosing] = useState(false)
  const [featuresOpen, setFeaturesOpen] = useState(false)
  const [schoolProjectsOpen, setSchoolProjectsOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [user, setUser] = useState<{ email?: string } | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [darkMode, setDarkMode] = useState(() => typeof window !== 'undefined' && window.localStorage.getItem('grobaltech-theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light'
    window.localStorage.setItem('grobaltech-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  function toggleTheme() { setDarkMode(value => !value) }

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', handleKeyDown)
    return () => { document.body.style.overflow = previousOverflow; document.documentElement.style.overflow = previousRootOverflow; window.removeEventListener('keydown', handleKeyDown) }
  }, [open])

  useEffect(() => {
    let active = true
    void supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user ? { email: data.user.email } : null) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { email: session.user.email } : null)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  function closeMobileMenu() {
    if (!open || drawerClosing) return
    setDrawerClosing(true)
    window.setTimeout(() => { setOpen(false); setDrawerClosing(false) }, 360)
  }

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    setSigningOut(false)
    if (!error) { setAccountOpen(false); closeMobileMenu(); window.location.assign('/') }
  }

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/assets/grobaltech-logo.svg" alt="Grobaltech Technologies" className="h-11 w-11 shrink-0 object-contain" />
            <span className="text-xl font-bold tracking-tight text-dark-900">GROBALTECH</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-8">
            {navItems.slice(0, 4).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive && item.to === '/'
                      ? 'text-primary-600 border-b-2 border-primary-500 pb-1'
                      : 'text-slate-700 hover:text-primary-600'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="relative">
              <button
                type="button"
                aria-expanded={featuresOpen}
                aria-haspopup="true"
                onClick={() => setFeaturesOpen(!featuresOpen)}
                className={`inline-flex items-center gap-1 text-sm font-medium transition ${
                  featuresOpen ? 'text-primary-600' : 'text-slate-700 hover:text-primary-600'
                }`}
              >
                Features
                <ChevronDown className={`w-4 h-4 transition-transform ${featuresOpen ? 'rotate-180' : ''}`} />
              </button>
              {featuresOpen && (
                <div className="absolute left-0 top-full mt-4 w-[23rem] rounded-2xl border border-slate-100 bg-white p-3 shadow-xl shadow-slate-900/10">
                  <div className="flex items-center gap-3 rounded-xl p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-600"><GraduationCap className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1"><Link to="/features/school-management-system/" onClick={() => setFeaturesOpen(false)} className="block text-sm font-semibold text-slate-800 hover:text-primary-700">School Management System</Link><span className="mt-1 block text-xs text-slate-500">Explore the school websites built on Grobaltech</span></span>
                    <button type="button" onClick={() => setSchoolProjectsOpen(value => !value)} aria-label="Toggle school projects" aria-expanded={schoolProjectsOpen} className="rounded-lg p-2 text-slate-500 hover:bg-primary-50 hover:text-primary-700"><ChevronDown className={`h-4 w-4 transition-transform ${schoolProjectsOpen ? 'rotate-180' : ''}`} /></button>
                  </div>
                  <a href="/features/social-publisher/" onClick={() => setFeaturesOpen(false)} className="mx-3 mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><Share2 className="h-4 w-4 text-primary-600" /> Social Publisher <span className="ml-auto text-xs text-primary-600">Explore →</span></a>
                  <Link to="/features/money-lending/" onClick={() => setFeaturesOpen(false)} className="mx-3 mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><CircleDollarSign className="h-4 w-4 text-emerald-600" /> Money Lending <span className="ml-auto text-xs text-primary-600">Explore →</span></Link>
                  <Link to="/features/hospital-management-system/" onClick={() => setFeaturesOpen(false)} className="mx-3 mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><HeartPulse className="h-4 w-4 text-rose-600" /> Hospital Management System <span className="ml-auto text-xs text-primary-600">Explore →</span></Link>
                  {schoolProjectsOpen && <div className="mt-2 border-t border-slate-100 pt-2"><p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">School projects</p>
                    {schoolProjects.map(project => <a key={project.slug} href={`/school/${project.slug}`} target="_blank" rel="noopener noreferrer" onClick={() => setFeaturesOpen(false)} className="flex items-start justify-between gap-3 rounded-xl px-3 py-3 transition hover:bg-primary-50 group">
                      <span><span className="block text-sm font-semibold text-slate-800 group-hover:text-primary-700">{project.label}</span><span className="mt-1 block text-xs text-slate-500">{project.description}</span></span><ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-primary-600" />
                    </a>)}
                  </div>}
                </div>
              )}
            </div>

            <Link to="/features/hospital-management-system/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 transition hover:text-primary-700"><HeartPulse className="h-4 w-4 text-rose-600" /> Hospitals</Link>

            <a href="/features/social-publisher/" className="text-sm font-semibold text-primary-700 transition hover:text-primary-600">Social Publisher</a>

            {navItems.slice(4).map((item) => (
              <NavLink key={item.to} to={item.to} className="text-sm font-medium text-slate-700 transition hover:text-primary-600">
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={() => window.dispatchEvent(new Event('grobaltech:open-search'))} aria-label="Search products" title="Search (Ctrl+K)" className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 hover:bg-primary-50 hover:text-primary-600 transition"><Search className="w-5 h-5" /></button>
            <button type="button" onClick={toggleTheme} aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} title={darkMode ? "Light mode" : "Dark mode"} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600">{darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
            <div className="relative account-menu-anchor">
              <button type="button" onClick={() => setAccountOpen(value => !value)} aria-label="User account" aria-expanded={accountOpen} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600">
                <UserRound className="h-5 w-5" />
              </button>
              {accountOpen && (
                <div className="account-balloon-shell absolute right-0 top-full mt-3 w-72">
                  <svg className="account-balloon-outline" viewBox="0 0 288 220" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M258 2 L274 22 H270 Q280 22 280 32 V202 Q280 212 270 212 H18 Q8 212 8 202 V32 Q8 22 18 22 H246 Z" />
                  </svg>
                  <div className="account-balloon-panel relative p-2">
                  {user ? (
                    <>
                      <div className="border-b border-slate-100 px-3 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Signed in</p>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-800">{user.email || 'Your account'}</p>
                      </div>
                      <Link to="/my-account" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-700"><LayoutDashboard className="h-4 w-4"/> My Grobaltech account</Link>
                      <button type="button" disabled={signingOut} onClick={() => void handleSignOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"><LogOut className="h-4 w-4"/>{signingOut ? 'Signing out…' : 'Sign out'}</button>
                    </>
                  ) : (
                    <>
                      <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Your account</p>
                      <Link to="/account/login" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><UserRound className="h-4 w-4"/> Sign in</Link>
                      <Link to="/account/register" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700"><UserPlus className="h-4 w-4"/> Create Grobaltech account</Link>
                      <Link to="/platform/login" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-medium text-slate-500 hover:bg-slate-50">Staff & administrator login</Link>
                    </>
                  )}
                  </div>
                </div>
              )}
            </div>
            <a href="tel:+1237878222" className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-700">
              <span className="w-9 h-9 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center"><Phone className="w-4 h-4" /></span>
              <span className="hidden xl:inline">+123 7878 222</span>
            </a>
            <Link to="/contact" className="hidden sm:inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition shadow-lg shadow-primary-500/25">
              Get Started →
            </Link>
            <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => { if (open) closeMobileMenu(); else { setDrawerClosing(false); setOpen(true) } }} aria-label="Menu" aria-expanded={open}>
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

                {open && createPortal((
          <div className="mobile-nav-layer lg:hidden">
            <button type="button" className={`mobile-nav-backdrop ${drawerClosing ? 'is-closing' : ''}`} aria-label="Close navigation menu" onClick={closeMobileMenu} />
            <aside id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Main navigation" className={`mobile-nav-drawer ${drawerClosing ? 'is-closing' : ''}`}>
              <div className="mobile-nav-header">
                <Link to="/" onClick={closeMobileMenu} className="flex min-w-0 items-center gap-3"><img src="/assets/grobaltech-logo.svg" alt="" className="h-10 w-10 shrink-0 object-contain" /><span className="truncate text-base font-extrabold tracking-wide text-dark-900">GROBALTECH</span></Link>
                <button type="button" onClick={closeMobileMenu} aria-label="Close navigation menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-primary-50 hover:text-primary-700"><X className="h-5 w-5" /></button>
              </div>
              <nav className="mobile-nav-content" aria-label="Mobile navigation links">
                <p className="mobile-nav-label">Explore</p>
                {navItems.map((item) => <Link key={item.to} to={item.to} className="mobile-nav-link" onClick={closeMobileMenu}><span>{item.label}</span><span aria-hidden="true" className="text-slate-300">→</span></Link>)}
                <div className="mobile-nav-section">
                  <button type="button" onClick={() => setFeaturesOpen(value => !value)} aria-expanded={featuresOpen} className="mobile-nav-feature"><span className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-700"><GraduationCap className="h-5 w-5" /></span><span className="text-left"><span className="block text-sm font-bold">Features</span><span className="mt-0.5 block text-xs font-normal text-slate-500">Explore Grobaltech platforms</span></span></span><ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${featuresOpen ? "rotate-180" : ""}`} /></button>
                  {featuresOpen && <div className="mobile-nav-submenu">
                    <button type="button" onClick={() => setSchoolProjectsOpen(value => !value)} aria-expanded={schoolProjectsOpen} className="mobile-nav-sub-link"><span className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-primary-600" />School Management System</span><ChevronDown className={`h-4 w-4 transition-transform duration-300 ${schoolProjectsOpen ? "rotate-180" : ""}`} /></button>
                    {schoolProjectsOpen && <div className="mobile-nav-projects">{schoolProjects.map(project => <a key={project.slug} href={"/school/" + project.slug} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="mobile-nav-project"><span className="block text-sm font-semibold text-slate-800">{project.label}</span><span className="mt-1 block text-xs text-slate-500">{project.description}</span></a>)}</div>}
                    <a href="/features/social-publisher/" onClick={() => setOpen(false)} className="mobile-nav-sub-link"><span className="flex items-center gap-2"><Share2 className="h-4 w-4 text-primary-600" />Social Publisher</span><ExternalLink className="h-4 w-4 text-slate-400" /></a>
                    <Link to="/features/money-lending/" onClick={() => setOpen(false)} className="mobile-nav-sub-link"><span className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-emerald-600" />Money Lending</span><ExternalLink className="h-4 w-4 text-slate-400" /></Link>
                    <Link to="/features/hospital-management-system/" onClick={() => setOpen(false)} className="mobile-nav-sub-link"><span className="flex items-center gap-2"><HeartPulse className="h-4 w-4 text-rose-600" />Hospital Management System</span><ExternalLink className="h-4 w-4 text-slate-400" /></Link>
                  </div>}
                </div>
                <Link to="/features/hospital-management-system/" onClick={closeMobileMenu} className="mobile-nav-highlight"><HeartPulse className="h-5 w-5 text-rose-600" /><span>Hospital Management System</span><span className="ml-auto text-xs font-semibold">Explore →</span></Link>
                <a href="/features/social-publisher/" onClick={() => setOpen(false)} className="mobile-nav-highlight"><Share2 className="h-5 w-5" /><span>Social Publisher</span><span className="ml-auto text-xs font-semibold">Explore →</span></a>
                <button type="button" onClick={toggleTheme} className="mobile-nav-link mt-3 w-full" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}><span className="flex items-center gap-3">{darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{darkMode ? "Light mode" : "Dark mode"}</span><span aria-hidden="true">↔</span></button>
                <div className="mobile-nav-account">
                  <button type="button" onClick={() => setAccountOpen(value => !value)} aria-expanded={accountOpen} className="mobile-nav-feature">
                    <span className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-700"><UserRound className="h-5 w-5" /></span><span className="text-left"><span className="block text-sm font-bold">Your account</span><span className="mt-0.5 block text-xs font-normal text-slate-500">{user ? user.email : 'Sign in or create an account'}</span></span></span>
                    <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${accountOpen ? "rotate-180" : ""}`} />
                  </button>
                  {accountOpen && <div className="account-balloon-shell mobile-account-balloon relative mt-2 w-full">
                    <svg className="account-balloon-outline" viewBox="0 0 288 220" preserveAspectRatio="none" aria-hidden="true"><path d="M260 0 L238 22 H16 Q8 22 8 30 V204 Q8 212 16 212 H272 Q280 212 280 204 V30 Q280 22 272 22 H282 Z" /></svg>
                    <div className="account-balloon-panel relative p-2">
                      {user ? <><Link to="/my-account" onClick={() => setOpen(false)} className="mobile-nav-link"><span className="flex items-center gap-3"><LayoutDashboard className="h-4 w-4 text-primary-600" />My Grobaltech account</span><span>→</span></Link><Link to="/my-account/profile" onClick={() => setOpen(false)} className="mobile-nav-link"><span className="flex items-center gap-3"><UserRound className="h-4 w-4 text-primary-600" />Professional profile</span><span>→</span></Link><button type="button" disabled={signingOut} onClick={() => void handleSignOut()} className="mobile-nav-link w-full text-left text-red-600"><span className="flex items-center gap-3"><LogOut className="h-4 w-4" />{signingOut ? "Signing out…" : "Sign out"}</span></button></> : <><Link to="/account/login" onClick={() => setOpen(false)} className="mobile-nav-link"><span className="flex items-center gap-3"><UserRound className="h-4 w-4 text-primary-600" />Sign in</span><span>→</span></Link><Link to="/account/register" onClick={() => setOpen(false)} className="mobile-nav-link"><span className="flex items-center gap-3"><UserPlus className="h-4 w-4 text-primary-600" />Create Grobaltech account</span><span>→</span></Link><Link to="/platform/login" onClick={() => setOpen(false)} className="mobile-nav-link"><span>Staff &amp; administrator login</span><span>→</span></Link></>}
                    </div>
                  </div>}
                </div>
              </nav>
              <div className="mobile-nav-footer"><Link to="/contact" onClick={() => setOpen(false)} className="mobile-nav-cta">Get Started <span aria-hidden="true">→</span></Link><p>Grobaltech Technologies · Digital solutions for growth</p></div>
            </aside>
          </div>
        ), document.body)}
      </div>
    </header>
  )
}
