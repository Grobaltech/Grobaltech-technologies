import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowUp, Search, Settings2, X, ArrowRight, Package, Globe2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { loadDynamicSiteSearchIndex, searchSiteIndex, type SiteSearchEntry } from '../lib/siteSearch'

export default function InteractionTools() {
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [dynamicEntries, setDynamicEntries] = useState<SiteSearchEntry[]>([])
  const [indexLoading, setIndexLoading] = useState(false)
  const [productResults, setProductResults] = useState<Array<{id:string;name:string;slug:string;description?:string|null;category?:string|null}>>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [primary, setPrimary] = useState('#8b5cf6')
  const [secondary, setSecondary] = useState('#0f172a')
  const [layout, setLayout] = useState<'wide' | 'boxed'>('wide')
  const [pattern, setPattern] = useState<'none' | 'dots' | 'grid'>('none')

  useEffect(() => {
    const finish = () => window.setTimeout(() => setLoading(false), 2600)
    if (document.readyState === 'complete') finish()
    else {
      window.addEventListener('load', finish, { once: true })
      const fallback = window.setTimeout(finish, 5500)
      return () => { window.removeEventListener('load', finish); window.clearTimeout(fallback) }
    }
  }, [])

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0)
    }
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty('--brand-primary', primary)
    document.documentElement.style.setProperty('--brand-secondary', secondary)
    document.documentElement.dataset.layout = layout
    document.documentElement.dataset.pattern = pattern
  }, [primary, secondary, layout, pattern])

  useEffect(() => {
    const openSearch = () => setSearchOpen(true)
    window.addEventListener('grobaltech:open-search', openSearch)
    return () => window.removeEventListener('grobaltech:open-search', openSearch)
  }, [])

  useEffect(() => {
    if (!searchOpen || dynamicEntries.length > 0) return
    let active = true
    setIndexLoading(true)
    void loadDynamicSiteSearchIndex().then(entries => {
      if (active) setDynamicEntries(entries)
    }).catch(error => {
      console.error('Unable to load dynamic website search index', error)
    }).finally(() => {
      if (active) setIndexLoading(false)
    })
    return () => { active = false }
  }, [searchOpen, dynamicEntries.length])

  useEffect(() => {
    if (!searchOpen || searchQuery.trim().length < 2) { setProductResults([]); setProductsLoading(false); return }
    let active = true
    const timer = window.setTimeout(async () => {
      setProductsLoading(true)
      const term = searchQuery.trim().replace(/[,%()]/g, ' ')
      const { data } = await supabase.from('products').select('id,name,slug,description,category').eq('in_stock', true).or(`name.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%`).limit(6)
      if (active) { setProductResults(data || []); setProductsLoading(false) }
    }, 220)
    return () => { active = false; window.clearTimeout(timer) }
  }, [searchOpen, searchQuery])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setSearchOpen(false); setSettingsOpen(false) }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return <>
    {loading && <div className="site-preloader" aria-label="Loading Grobaltech">
      <button type="button" className="preloader-close" onClick={() => setLoading(false)} aria-label="Skip loading screen" title="Skip intro"><X size={19}/><span>Skip</span></button>
      <div className="preloader-mark">G</div><span className="preloader-name">GROBALTECH</span>
      <span className="preloader-track"><span /></span><span className="preloader-caption">Preparing your experience</span>
    </div>}
    <div className="fixed bottom-6 right-6 z-[70] flex flex-col gap-3 items-center">
      <button onClick={() => setSettingsOpen(true)} aria-label="Open appearance settings" className="w-11 h-11 rounded-full bg-slate-900 text-white shadow-xl flex items-center justify-center hover:bg-primary-600 transition"><Settings2 size={19}/></button>
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Scroll to top" className={`scroll-progress ${progress > 3 ? 'is-visible' : ''}`} style={{ '--scroll-progress': `${progress}%` } as CSSProperties}><ArrowUp size={19}/></button>
    </div>
    {settingsOpen && <div className="fixed inset-0 z-[90] bg-slate-950/40 backdrop-blur-sm flex justify-end" onMouseDown={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false) }}>
      <aside className="w-full max-w-sm bg-white h-full p-7 shadow-2xl overflow-y-auto animate-panel-in">
        <div className="flex justify-between items-center mb-8"><div><p className="text-xs uppercase tracking-widest text-primary-600 font-bold">Personalize</p><h2 className="text-2xl font-bold text-slate-900">Theme settings</h2></div><button onClick={() => setSettingsOpen(false)} aria-label="Close settings" className="p-2 rounded-full hover:bg-slate-100"><X/></button></div>
        <label className="block text-sm font-semibold mb-2">Primary colour</label><input aria-label="Primary colour" type="color" value={primary} onChange={e => setPrimary(e.target.value)} className="w-full h-12 mb-6 cursor-pointer"/>
        <label className="block text-sm font-semibold mb-2">Secondary colour</label><input aria-label="Secondary colour" type="color" value={secondary} onChange={e => setSecondary(e.target.value)} className="w-full h-12 mb-6 cursor-pointer"/>
        <label className="block text-sm font-semibold mb-2">Page width</label><div className="grid grid-cols-2 gap-2 mb-6"><button onClick={() => setLayout('wide')} className={`p-3 rounded-xl border ${layout === 'wide' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200'}`}>Wide</button><button onClick={() => setLayout('boxed')} className={`p-3 rounded-xl border ${layout === 'boxed' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200'}`}>Boxed</button></div>
        <label className="block text-sm font-semibold mb-2">Background pattern</label><div className="grid grid-cols-3 gap-2 mb-8">{(['none','dots','grid'] as const).map(v => <button key={v} onClick={() => setPattern(v)} className={`p-3 rounded-xl border capitalize ${pattern === v ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200'}`}>{v}</button>)}</div>
        <button onClick={() => {setPrimary('#8b5cf6');setSecondary('#0f172a');setLayout('wide');setPattern('none')}} className="w-full py-3 rounded-full border border-slate-300 font-semibold hover:bg-slate-50">Reset appearance</button>
        <p className="text-xs text-slate-400 mt-4">Changes preview instantly and apply to this browsing session.</p>
      </aside>
    </div>}
    {searchOpen && <div
      className="fixed inset-0 z-[95] min-h-[100dvh] overflow-y-auto bg-slate-950/95 backdrop-blur-xl p-4 sm:p-8 animate-search-screen"
      role="dialog" aria-modal="true" aria-label="Search the Grobaltech website"
      onMouseDown={e => { if (e.target === e.currentTarget) setSearchOpen(false) }}
    >
      <button type="button" onClick={() => { setSearchOpen(false); setSearchQuery('') }} aria-label="Close search" title="Close search" className="fixed right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition hover:rotate-90 hover:bg-white hover:text-slate-950"><X size={24}/></button>
      <div className="mx-auto w-full max-w-4xl pb-12 pt-16 sm:pt-20">
        <div className="mb-8 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.3em] text-primary-300">Grobaltech website search</p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">Search across Grobaltech</h2>
          <p className="mt-3 text-sm text-slate-400">Find public pages, school websites, professional profiles, platforms, services and shop products.</p>
        </div>
        <form onSubmit={e => { e.preventDefault(); const first = searchSiteIndex(searchQuery, dynamicEntries)[0]; if (first) window.location.href = first.url; else if (searchQuery.trim()) window.location.href = '/products?search=' + encodeURIComponent(searchQuery.trim()) }} className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-2 shadow-2xl focus-within:border-primary-400">
          <Search className="ml-3 shrink-0 text-primary-300" size={23}/>
          <input autoFocus value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search schools, loans, POS, services, products…" className="min-w-0 flex-1 bg-transparent px-1 py-3 text-base text-white outline-none placeholder:text-slate-400 sm:text-lg" aria-label="Search all Grobaltech content"/>
          {searchQuery && <button type="button" onClick={() => setSearchQuery('')} className="rounded-full px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10">Clear</button>}
          <button type="submit" className="hidden shrink-0 items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-500 sm:inline-flex">Search <ArrowRight size={16}/></button>
        </form>
        <div className="mt-8 space-y-7">\n          {indexLoading && <p className="text-center text-xs text-slate-400">Loading the latest published pages…</p>}
          {searchQuery.trim().length < 2 ? <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">Start typing to search the website.</div> : <>
            <section>
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white"><Globe2 size={17} className="text-primary-300"/> Website pages</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {searchSiteIndex(searchQuery, dynamicEntries).map(result => <a key={result.url} href={result.url} onClick={() => setSearchOpen(false)} className="group rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-primary-400/60 hover:bg-white/10">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300">{result.category}</span>
                  <span className="mt-1 flex items-center justify-between gap-2 font-semibold text-white">{result.title}<ArrowRight size={15} className="shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-primary-300"/></span>
                  <span className="mt-1 block text-xs leading-5 text-slate-400">{result.description}</span>
                </a>)}
              </div>
              {searchSiteIndex(searchQuery, dynamicEntries).length === 0 && <p className="rounded-xl bg-white/5 p-4 text-sm text-slate-400">No matching pages found.</p>}
            </section>
            <section>
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white"><Package size={17} className="text-primary-300"/> Shop products</div>
              {productsLoading ? <p className="text-sm text-slate-400">Searching products…</p> : productResults.length ? <div className="grid gap-2 sm:grid-cols-2">{productResults.map(product => <a key={product.id} href={`/products/${product.slug}`} onClick={() => setSearchOpen(false)} className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-primary-400/60 hover:bg-white/10"><span className="min-w-0"><span className="block truncate font-semibold text-white">{product.name}</span><span className="mt-1 block truncate text-xs text-slate-400">{product.category || product.description || 'Shop product'}</span></span><ArrowRight size={16} className="shrink-0 text-slate-500 group-hover:text-primary-300"/></a>)}</div> : <p className="text-sm text-slate-400">No matching shop products found.</p>}
            </section>
          </>}
        </div>
        <p className="mt-8 text-center text-xs text-slate-500">Press Esc to close · Search includes published Grobaltech pages, active school websites, public professional profiles and available shop products.</p>
      </div>
    </div>}
    <button onClick={() => setSearchOpen(true)} aria-label="Open search" title="Search (Ctrl+K)" className="sr-only">Search</button>
  </>
}
