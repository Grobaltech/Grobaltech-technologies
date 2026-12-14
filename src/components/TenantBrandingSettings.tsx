import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, RotateCcw, Save, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { isHexColor, normalizeHexColor, suggestLogoPalette } from '../lib/branding-colors'

export type TenantBranding = {
  logo_url: string | null
  logo_path: string | null
  primary_color: string
  secondary_color: string
  accent_color: string
  font_family: string
  corner_style: 'rounded' | 'soft' | 'square'
}
export const DEFAULT_TENANT_BRANDING: TenantBranding = {
  logo_url: null, logo_path: null, primary_color: '#462396',
  secondary_color: '#1F2937', accent_color: '#E11973',
  font_family: 'Plus Jakarta Sans', corner_style: 'rounded',
}
const fonts = ['Plus Jakarta Sans','Inter','Manrope','Nunito','Poppins','Lato','Roboto','DM Sans','Open Sans']
const field = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400'

export default function TenantBrandingSettings({ tenantType, tenantId, tenantName, userRole, onBrandingChange }: {
  tenantType: 'school' | 'hospital' | 'social'; tenantId: string; tenantName: string; userRole: string;
  onBrandingChange?: (value: TenantBranding) => void
}) {
  const [draft,setDraft] = useState<TenantBranding>(DEFAULT_TENANT_BRANDING)
  const [saved,setSaved] = useState<TenantBranding>(DEFAULT_TENANT_BRANDING)
  const [loading,setLoading] = useState(true)
  const [saving,setSaving] = useState(false)
  const [uploading,setUploading] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [pendingDelete,setPendingDelete] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [resolvedRole,setResolvedRole] = useState(userRole)
  useEffect(() => {
    let active = true
    if (userRole) { setResolvedRole(userRole); return }
    void supabase.auth.getUser().then(async ({data:auth}) => {
      if (!auth.user || !active) return
      const table = tenantType === 'school' ? 'school_members' : tenantType === 'hospital' ? 'hospital_memberships' : 'social_workspace_members'
      const key = tenantType === 'school' ? 'school_id' : tenantType === 'hospital' ? 'hospital_id' : 'workspace_id'
      const {data} = await supabase.from(table).select('role').eq(key,tenantId).eq('user_id',auth.user.id).eq('active',true).maybeSingle()
      if (active && data?.role) setResolvedRole(String(data.role))
    })
    return () => { active = false }
  }, [tenantType,tenantId,userRole])
  const canManage = tenantType === 'school'
    ? ['owner','admin','school_director','headteacher'].includes(resolvedRole)
    : tenantType === 'hospital'
      ? ['hospital_owner','hospital_admin'].includes(resolvedRole)
      : ['owner','admin'].includes(resolvedRole)

  useEffect(() => {
    let active = true
    void supabase.from('tenant_branding').select('logo_url,logo_path,primary_color,secondary_color,accent_color,font_family,corner_style')
      .eq('tenant_type',tenantType).eq('tenant_id',tenantId).maybeSingle()
      .then(({data,error:queryError}) => {
        if (!active) return
        if (queryError) setError(queryError.message)
        const value = {...DEFAULT_TENANT_BRANDING,...(data || {})} as TenantBranding
        setDraft(value); setSaved(value); onBrandingChange?.(value); setLoading(false)
      })
    return () => { active = false }
  }, [tenantType,tenantId])

  function patch<K extends keyof TenantBranding>(key: K,value: TenantBranding[K]) {
    setDraft(current => ({...current,[key]:value}))
  }
  const colorsValid = isHexColor(draft.primary_color) && isHexColor(draft.secondary_color) && isHexColor(draft.accent_color)
  function updateHex(key: 'primary_color'|'secondary_color'|'accent_color', value: string) {
    patch(key, value.toUpperCase())
  }
  function normalizeHex(key: 'primary_color'|'secondary_color'|'accent_color') {
    const value = draft[key]
    if (/^#?[0-9a-fA-F]{3}$/.test(value) || /^#?[0-9a-fA-F]{6}$/.test(value)) patch(key, normalizeHexColor(value))
  }
  async function upload(file?: File) {
    if (!file || !canManage) return
    setError(''); setNotice('')
    if (!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)) { setError('Choose a PNG, JPG, WEBP or SVG logo.'); return }
    if (file.size > 2*1024*1024) { setError('Logo files must be 2 MB or smaller.'); return }
    setUploading(true)
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
    const path = tenantType+'/'+tenantId+'/logo-'+Date.now()+'.'+ext
    const {error:uploadError} = await supabase.storage.from('tenant-branding').upload(path,file,{contentType:file.type,upsert:false,cacheControl:'3600'})
    if (uploadError) { setError(uploadError.message); setUploading(false); return }
    const {data} = supabase.storage.from('tenant-branding').getPublicUrl(path)
    let palette = null
    let paletteMessage = ''
    try { palette = await suggestLogoPalette(file) } catch (paletteError) { paletteMessage = paletteError instanceof Error ? paletteError.message : 'Automatic colour detection was unavailable.' }
    if (draft.logo_path && draft.logo_path !== saved.logo_path) await supabase.storage.from('tenant-branding').remove([draft.logo_path])
    setPendingDelete(saved.logo_path)
    const next = {...draft,logo_url:data.publicUrl,logo_path:path,...(palette || {})}
    setDraft(next); onBrandingChange?.(next); setUploading(false); setNotice(palette ? 'Logo uploaded. We suggested primary, secondary and accent colours from the logo. Review or edit the hex codes, then save.' : 'Logo uploaded. '+paletteMessage+' Enter your colours manually, then save.')
  }
  async function save() {
    if (!canManage || !colorsValid) return
    setSaving(true); setError(''); setNotice('')
    const {data:auth} = await supabase.auth.getUser()
    const payload = {...draft,tenant_type:tenantType,tenant_id:tenantId,updated_by:auth.user?.id ?? null,updated_at:new Date().toISOString()}
    const {data,error:saveError} = await supabase.from('tenant_branding').upsert(payload,{onConflict:'tenant_type,tenant_id'}).select('tenant_id').maybeSingle()
    if (saveError) setError(saveError.message)
    else if (!data) setError('No branding record was saved. Check your tenant administrator permissions.')
    else {
      if (pendingDelete && pendingDelete !== draft.logo_path) await supabase.storage.from('tenant-branding').remove([pendingDelete])
      setPendingDelete(null); setSaved(draft); onBrandingChange?.(draft); setNotice('Branding saved for '+tenantName+'.')
    }
    setSaving(false)
  }
  async function removeLogo() {
    if (!canManage) return
    if (draft.logo_path && draft.logo_path !== saved.logo_path) await supabase.storage.from('tenant-branding').remove([draft.logo_path])
    setPendingDelete(saved.logo_path)
    const next = {...draft,logo_url:null,logo_path:null}
    setDraft(next); onBrandingChange?.(next); setNotice('Logo removal is pending. Save changes to confirm.')
  }
  function reset() { setDraft(saved); setPendingDelete(null); setError(''); setNotice('Unsaved changes discarded.'); onBrandingChange?.(saved) }

  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold text-slate-900">Branding & appearance</h3><p className="mt-1 text-sm text-slate-500">Manage the identity shown inside {tenantName}'s workspace. This does not change Grobaltech's public website branding.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{canManage?'Administrator access':'View only'}</span></div>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    {loading?<p className="py-8 text-sm text-slate-500">Loading tenant branding…</p>:<div className="mt-5 grid gap-5 lg:grid-cols-[.75fr_1.25fr]">
      <div className="rounded-2xl border border-dashed border-slate-300 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Logo</p><div className="mt-3 grid min-h-36 place-items-center rounded-xl bg-slate-50 p-4">{draft.logo_url?<img src={draft.logo_url} alt={tenantName+' logo preview'} className="max-h-24 max-w-full object-contain"/>:<div className="text-center"><ImagePlus className="mx-auto text-slate-400" size={30}/><p className="mt-2 text-sm text-slate-500">No logo uploaded</p></div>}</div><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" disabled={!canManage||uploading} onChange={e=>{void upload(e.target.files?.[0]);e.currentTarget.value=''}}/><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!canManage||uploading} onClick={()=>fileRef.current?.click()} className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{uploading?'Uploading…':'Upload logo'}</button>{draft.logo_url&&<button type="button" disabled={!canManage||uploading} onClick={()=>void removeLogo()} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold"><Trash2 size={15}/> Remove</button>}</div><p className="mt-2 text-xs text-slate-400">PNG, JPG, WEBP or SVG · maximum 2 MB.</p></div>
      <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3">{([['Primary colour','primary_color'],['Secondary colour','secondary_color'],['Accent colour','accent_color']] as const).map(([label,key])=><label key={key} className="text-xs font-bold">{label}<div className="mt-1.5 flex items-center gap-2 rounded-xl border p-2"><input type="color" aria-label={label+' picker'} disabled={!canManage} value={isHexColor(draft[key])?draft[key]:'#462396'} onChange={e=>patch(key,e.target.value.toUpperCase())} className="h-9 w-10 bg-transparent"/><input type="text" aria-label={label+' hexadecimal code'} disabled={!canManage} value={draft[key]} onChange={e=>updateHex(key,e.target.value)} onBlur={()=>normalizeHex(key)} maxLength={7} spellCheck={false} placeholder="#462396" className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs uppercase outline-none focus:border-violet-400"/>{isHexColor(draft[key])?<span className="text-emerald-600">✓</span>:<span className="text-rose-600">!</span>}</div></label>)}</div>{!colorsValid&&<p className="text-xs text-rose-600">Enter valid six-digit hexadecimal codes (for example, #462396) for all three colours before saving.</p>}
      <label className="block text-xs font-bold">Typography / font family<select className={field} disabled={!canManage} value={draft.font_family} onChange={e=>patch('font_family',e.target.value)}>{fonts.map(font=><option key={font}>{font}</option>)}</select></label>
      <fieldset disabled={!canManage}><legend className="text-xs font-bold">Interface corner style</legend><div className="mt-2 grid grid-cols-3 gap-2">{(['rounded','soft','square'] as const).map(value=><label key={value} className={'cursor-pointer rounded-xl border p-3 text-center text-sm font-semibold '+(draft.corner_style===value?'border-violet-500 bg-violet-50 text-violet-700':'border-slate-200 text-slate-600')}><input className="sr-only" type="radio" name={tenantType+'-corner-style'} checked={draft.corner_style===value} onChange={()=>patch('corner_style',value)}/>{value.charAt(0).toUpperCase()+value.slice(1)}</label>)}</div></fieldset>
      <div className="rounded-xl border p-4" style={{background:draft.secondary_color,color:'#fff',fontFamily:draft.font_family,borderRadius:draft.corner_style==='square'?0:draft.corner_style==='soft'?12:20}}><div className="flex items-center gap-3">{draft.logo_url&&<img src={draft.logo_url} alt="" className="h-9 max-w-20 object-contain"/>}<div><p className="text-[10px] font-bold opacity-75">LIVE PREVIEW</p><p className="font-bold">{tenantName}</p></div></div><div className="mt-4 flex gap-2"><span className="rounded-lg px-3 py-2 text-xs font-bold" style={{background:draft.primary_color}}>Primary action</span><span className="rounded-lg px-3 py-2 text-xs font-bold text-slate-900" style={{background:draft.accent_color}}>Accent highlight</span></div></div>
      {!canManage&&<p className="text-xs text-slate-500">Only this tenant's authorised administrator can change branding.</p>}
      {canManage&&<div className="flex flex-wrap gap-2"><button type="button" disabled={saving||uploading||!colorsValid} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving?<Loader2 className="animate-spin" size={16}/>:<Save size={16}/>} Save branding</button><button type="button" disabled={saving||uploading} onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"><RotateCcw size={15}/> Discard changes</button></div>}
      </div>
    </div>}
  </section>
}
