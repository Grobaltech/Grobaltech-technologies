import { Link, NavLink } from 'react-router-dom'
import { Phone, Menu, Search, ChevronDown, GraduationCap, UserRound, LogOut, LayoutDashboard, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/#services', label: 'Services' },
  { to: '/#about', label: 'About' },
  { to: '/products', label: 'Shop' },
  { to: '/#projects', label: 'Projects' },
  { to: '/contact', label: 'Contact' },
]

const featureItems = [
  { to: '/schools/register', label: 'School Management System', description: 'A connected platform for schools', icon: GraduationCap },
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const [featuresOpen, setFeaturesOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [user, setUser] = useState<{ email?: string } | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true
    void supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user ? { email: data.user.email } : null) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { email: session.user.email } : null)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    setSigningOut(false)
    if (!error) { setAccountOpen(false); setOpen(false); window.location.assign('/') }
  }

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-primary-500/30">
              G
            </div>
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
                <div className="absolute left-0 top-full mt-4 w-80 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-900/10">
                  {featureItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setFeaturesOpen(false)}
                        className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-primary-50 group"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-600">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-primary-700">{item.label}</span>
                          <span className="mt-1 block text-xs text-slate-500">{item.description}</span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>

            {navItems.slice(4).map((item) => (
              <NavLink key={item.to} to={item.to} className="text-sm font-medium text-slate-700 transition hover:text-primary-600">
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={() => window.dispatchEvent(new Event('grobaltech:open-search'))} aria-label="Search products" title="Search (Ctrl+K)" className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 hover:bg-primary-50 hover:text-primary-600 transition"><Search className="w-5 h-5" /></button>
            <div className="relative">
              <button type="button" onClick={() => setAccountOpen(value => !value)} aria-label="User account" aria-expanded={accountOpen} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600">
                <UserRound className="h-5 w-5" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full mt-3 w-72 overflow-hidden rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-900/10">
                  {user ? (
                    <>
                      <div className="border-b border-slate-100 px-3 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Signed in</p>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-800">{user.email || 'Your account'}</p>
                      </div>
                      <Link to="/dashboard" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-700"><LayoutDashboard className="h-4 w-4"/> My workspace</Link>
                      <button type="button" disabled={signingOut} onClick={() => void handleSignOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"><LogOut className="h-4 w-4"/>{signingOut ? 'Signing out…' : 'Sign out'}</button>
                    </>
                  ) : (
                    <>
                      <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Your account</p>
                      <Link to="/schools/login" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><UserRound className="h-4 w-4"/> Sign in</Link>
                      <Link to="/schools/register" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700"><UserPlus className="h-4 w-4"/> Create an account / Register school</Link>
                    </>
                  )}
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
            <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden pb-4 border-t border-slate-100">
            <nav className="flex flex-col gap-1 pt-3">
              {navItems.map((item) => (
                <Link key={item.to} to={item.to} className="px-3 py-2 rounded-lg text-slate-700 hover:bg-primary-50 hover:text-primary-600" onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-slate-100 pt-2">
                <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">Account</p>
                {user ? (
                  <>
                    <p className="truncate px-3 py-1 text-xs text-slate-500">{user.email}</p>
                    <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-primary-50"><LayoutDashboard className="h-4 w-4"/> My workspace</Link>
                    <button type="button" disabled={signingOut} onClick={() => void handleSignOut()} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4"/>{signingOut ? 'Signing out…' : 'Sign out'}</button>
                  </>
                ) : (
                  <>
                    <Link to="/schools/login" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-primary-50"><UserRound className="h-4 w-4"/> Sign in</Link>
                    <Link to="/schools/register" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-primary-50"><UserPlus className="h-4 w-4"/> Create an account / Register school</Link>
                  </>
                )}
              </div>
              <button type="button" onClick={() => setFeaturesOpen(!featuresOpen)} aria-expanded={featuresOpen} className="flex w-full items-center justify-between px-3 py-2 rounded-lg text-left font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-600">
                <span>Features</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${featuresOpen ? 'rotate-180' : ''}`} />
              </button>
              {featuresOpen && (
                <div className="ml-3 border-l-2 border-primary-100 pl-3">
                  {featureItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <Link key={item.to} to={item.to} onClick={() => { setOpen(false); setFeaturesOpen(false) }} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-primary-50 hover:text-primary-600">
                        <Icon className="h-5 w-5 text-primary-600" />
                        {item.label}
                      </Link>
                    )
                  })}
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
