import { Link, NavLink } from 'react-router-dom'
import { Phone, Menu, Search, ChevronDown, GraduationCap } from 'lucide-react'
import { useState } from 'react'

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
