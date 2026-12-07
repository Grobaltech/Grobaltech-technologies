import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle2, Edit3, ExternalLink, ImagePlus, Loader2,
  Package, Plus, RefreshCw, Search, ShoppingBag, Star, Trash2, X
} from 'lucide-react'
import { supabase, type Product } from '../lib/supabase'

type ProductForm = {
  name: string
  slug: string
  description: string
  price: string
  compare_at_price: string
  image_url: string
  category: string
  is_featured: boolean
  in_stock: boolean
}

const emptyForm: ProductForm = {
  name: '', slug: '', description: '', price: '0',
  compare_at_price: '', image_url: '', category: '',
  is_featured: false, in_stock: true,
}

function makeSlug(value: string) {
  return value.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function PlatformProducts() {
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: queryError } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
    if (queryError) {
      setError(queryError.message)
      setProducts([])
    } else {
      setProducts((data || []) as Product[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      const { data: auth } = await supabase.auth.getUser()
      if (!alive) return
      if (!auth.user) {
        setAuthorized(false)
        setLoading(false)
        navigate('/schools/login?next=/platform/products', { replace: true })
        return
      }
      const { data: admin, error: adminError } = await supabase
        .from('platform_admins')
        .select('role,active')
        .eq('user_id', auth.user.id)
        .maybeSingle()
      if (!alive) return
      if (adminError || !admin?.active || admin.role !== 'super_admin') {
        setAuthorized(false)
        setLoading(false)
        return
      }
      setAuthorized(true)
      const { data, error: queryError } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
      if (!alive) return
      if (queryError) setError(queryError.message)
      else setProducts((data || []) as Product[])
      setLoading(false)
    })()
    return () => { alive = false }
  }, [navigate])

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return products
    return products.filter(product =>
      [product.name, product.slug, product.category || '', product.description || '']
        .join(' ').toLowerCase().includes(term)
    )
  }, [products, search])

  function startCreate() {
    setEditing(null)
    setForm(emptyForm)
    setError('')
    setNotice('')
    setFormOpen(true)
  }

  function startEdit(product: Product) {
    setEditing(product)
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: String(product.price ?? 0),
      compare_at_price: product.compare_at_price == null ? '' : String(product.compare_at_price),
      image_url: product.image_url || '',
      category: product.category || '',
      is_featured: Boolean(product.is_featured),
      in_stock: Boolean(product.in_stock),
    })
    setError('')
    setNotice('')
    setFormOpen(true)
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (authorized !== true) return
    const slug = makeSlug(form.slug || form.name)
    if (!slug) {
      setError('Enter a product name so a URL slug can be generated.')
      return
    }
    const price = Number(form.price)
    const compareAt = form.compare_at_price.trim() === '' ? null : Number(form.compare_at_price)
    if (!Number.isFinite(price) || price < 0 || (compareAt !== null && (!Number.isFinite(compareAt) || compareAt < 0))) {
      setError('Enter valid non-negative prices.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    const payload = {
      name: form.name.trim(),
      slug,
      description: form.description.trim() || null,
      price,
      compare_at_price: compareAt,
      image_url: form.image_url.trim() || null,
      category: form.category.trim() || null,
      is_featured: form.is_featured,
      in_stock: form.in_stock,
      updated_at: new Date().toISOString(),
    }
    const result = editing
      ? await supabase.from('products').update(payload).eq('id', editing.id)
      : await supabase.from('products').insert(payload)
    if (result.error) {
      setError(result.error.message)
    } else {
      setNotice(editing ? 'Product updated successfully.' : 'Product created successfully.')
      setFormOpen(false)
      setEditing(null)
      setForm(emptyForm)
      await loadProducts()
    }
    setSaving(false)
  }

  async function deleteProduct(product: Product) {
    if (authorized !== true || !window.confirm('Delete "' + product.name + '" from the public product catalogue? This cannot be undone.')) return
    setDeleting(product.id)
    setError('')
    setNotice('')
    const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id)
    if (deleteError) setError(deleteError.message)
    else {
      setProducts(current => current.filter(item => item.id !== product.id))
      setNotice('Product deleted.')
    }
    setDeleting(null)
  }

  if (authorized === null || (loading && authorized === true && products.length === 0 && !error)) {
    return <main className="grid min-h-[55vh] place-items-center text-sm font-semibold text-slate-500"><span className="inline-flex items-center gap-2"><Loader2 className="animate-spin" size={18}/> Loading product management…</span></main>
  }

  if (authorized === false) {
    return <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-9 text-center shadow-sm"><Package className="mx-auto text-primary-600" size={38}/><h1 className="mt-4 text-xl font-extrabold text-slate-900">Super Administrator access required</h1><p className="mt-2 text-sm leading-6 text-slate-500">Only active Grobaltech super administrators can manage the public product catalogue.</p><Link to="/platform" className="mt-5 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Return to dashboard</Link></section>
  }

  const featuredCount = products.filter(product => product.is_featured).length
  const availableCount = products.filter(product => product.in_stock).length

  return <section>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <Link to="/platform" className="inline-flex items-center gap-2 text-xs font-bold text-primary-700"><ArrowLeft size={15}/> Super Administrator dashboard</Link>
        <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[.2em] text-primary-600">Website content</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Products management</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Create and maintain the products displayed on the public Grobaltech website, including prices, images, featured placement and availability.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/products" target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600 hover:border-primary-200 hover:text-primary-700"><ExternalLink size={15}/> View public shop</Link>
        <button onClick={startCreate} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-primary-600/20 hover:bg-primary-700"><Plus size={16}/> Add product</button>
      </div>
    </div>

    <div className="mt-7 grid gap-3 sm:grid-cols-3">
      <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center gap-3 text-slate-400"><ShoppingBag size={18}/><span className="text-xs font-semibold">All products</span></div><p className="mt-3 text-2xl font-extrabold tabular-nums text-slate-900">{products.length}</p></article>
      <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center gap-3 text-slate-400"><Star size={18}/><span className="text-xs font-semibold">Featured products</span></div><p className="mt-3 text-2xl font-extrabold tabular-nums text-slate-900">{featuredCount}</p></article>
      <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center gap-3 text-slate-400"><Package size={18}/><span className="text-xs font-semibold">In stock</span></div><p className="mt-3 text-2xl font-extrabold tabular-nums text-slate-900">{availableCount}</p></article>
    </div>

    {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}

    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-extrabold text-slate-900">Product catalogue</h2><p className="mt-1 text-xs text-slate-400">Changes here appear on the public Products page.</p></div>
        <div className="flex w-full gap-2 sm:w-auto">
          <label className="relative min-w-0 flex-1 sm:w-64"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search products…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary-500"/></label>
          <button onClick={()=>void loadProducts()} disabled={loading} className="rounded-xl border border-slate-200 px-3 text-slate-500 hover:bg-slate-50 disabled:opacity-50" aria-label="Refresh products"><RefreshCw size={16} className={loading?'animate-spin':''}/></button>
        </div>
      </div>
      {loading ? <div className="grid min-h-40 place-items-center text-sm text-slate-400"><Loader2 className="animate-spin" size={20}/></div> : visibleProducts.length === 0 ? <div className="py-16 text-center"><ImagePlus className="mx-auto text-slate-300" size={34}/><h3 className="mt-3 font-bold text-slate-700">{products.length ? 'No matching products' : 'Your product catalogue is empty'}</h3><p className="mt-1 text-sm text-slate-400">{products.length ? 'Try another search term.' : 'Add your first product to publish it on the website.'}</p>{products.length===0 && <button onClick={startCreate} className="mt-4 rounded-xl bg-primary-600 px-4 py-2.5 text-xs font-bold text-white"><Plus size={14} className="mr-1 inline"/> Add your first product</button>}</div> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">Product</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Visibility</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3 text-right">Actions</th></tr></thead><tbody>{visibleProducts.map(product=><tr key={product.id} className="border-b border-slate-50 hover:bg-slate-50/70"><td className="px-3 py-3"><div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-100">{product.image_url ? <img src={product.image_url} alt="" className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center text-slate-300"><Package size={18}/></div>}</div><div className="min-w-0"><p className="font-bold text-slate-800">{product.name}</p><p className="mt-1 text-[10px] text-slate-400">/products/{product.slug}</p></div></div></td><td className="px-3 py-3"><p className="font-bold text-slate-800">${Number(product.price).toFixed(2)}</p>{product.compare_at_price != null && Number(product.compare_at_price)>Number(product.price) && <p className="mt-1 text-[10px] text-slate-400 line-through">${Number(product.compare_at_price).toFixed(2)}</p>}</td><td className="px-3 py-3 text-slate-500">{product.category || '—'}</td><td className="px-3 py-3">{product.is_featured ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">Featured</span> : <span className="text-slate-400">Standard</span>}</td><td className="px-3 py-3">{product.in_stock ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">In stock</span> : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">Unavailable</span>}</td><td className="px-3 py-3"><div className="flex justify-end gap-2"><button onClick={()=>startEdit(product)} className="inline-flex items-center gap-1.5 rounded-lg border border-primary-100 px-3 py-2 font-bold text-primary-700 hover:bg-primary-50"><Edit3 size={13}/> Edit</button><button onClick={()=>void deleteProduct(product)} disabled={deleting===product.id} className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label={'Delete '+product.name}>{deleting===product.id?<Loader2 className="animate-spin" size={14}/>:<Trash2 size={14}/>}</button></div></td></tr>)}</tbody></table></div>}
    </section>

    {formOpen && <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="product-form-title" className="my-6 w-full max-w-2xl rounded-3xl border border-white/60 bg-white p-5 shadow-2xl sm:p-7">
      <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-primary-600">Website catalogue</p><h2 id="product-form-title" className="mt-2 text-xl font-extrabold text-slate-900">{editing?'Edit product':'Add a product'}</h2><p className="mt-1 text-xs text-slate-500">Enter the product details that visitors will see on the public shop.</p></div><button onClick={()=>setFormOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100" aria-label="Close form"><X size={19}/></button></div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      <form onSubmit={event=>void saveProduct(event)} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Product name *<input required value={form.name} onChange={event=>setForm(current=>({...current,name:event.target.value,slug:editing?current.slug:makeSlug(event.target.value)}))} placeholder="e.g. Grobaltech branded polo shirt" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="block text-xs font-bold text-slate-600">URL slug *<input required value={form.slug} onChange={event=>setForm(current=>({...current,slug:makeSlug(event.target.value)}))} placeholder="grobaltech-polo-shirt" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/><span className="mt-1 block text-[10px] font-normal text-slate-400">Public address: /products/{makeSlug(form.slug||form.name)||'product-name'}</span></label>
        <label className="block text-xs font-bold text-slate-600">Category<input value={form.category} onChange={event=>setForm(current=>({...current,category:event.target.value}))} placeholder="Apparel, Accessories, Digital…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="block text-xs font-bold text-slate-600">Selling price (USD) *<input required min="0" step="0.01" type="number" value={form.price} onChange={event=>setForm(current=>({...current,price:event.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="block text-xs font-bold text-slate-600">Original price (USD)<input min="0" step="0.01" type="number" value={form.compare_at_price} onChange={event=>setForm(current=>({...current,compare_at_price:event.target.value}))} placeholder="Optional sale comparison" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Product image URL<input type="url" value={form.image_url} onChange={event=>setForm(current=>({...current,image_url:event.target.value}))} placeholder="https://…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Description<textarea rows={4} value={form.description} onChange={event=>setForm(current=>({...current,description:event.target.value}))} placeholder="Describe this product…" className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/></label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-600"><input type="checkbox" checked={form.is_featured} onChange={event=>setForm(current=>({...current,is_featured:event.target.checked}))} className="h-4 w-4 accent-primary-600"/> Feature on homepage</label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-600"><input type="checkbox" checked={form.in_stock} onChange={event=>setForm(current=>({...current,in_stock:event.target.checked}))} className="h-4 w-4 accent-primary-600"/> Available in public shop</label>
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2"><button type="button" onClick={()=>setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600">Cancel</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-xs font-bold text-white disabled:opacity-50">{saving?<Loader2 className="animate-spin" size={15}/>:<CheckCircle2 size={15}/>}{saving?'Saving…':editing?'Save changes':'Publish product'}</button></div>
      </form>
    </section></div>}
  </section>
}
