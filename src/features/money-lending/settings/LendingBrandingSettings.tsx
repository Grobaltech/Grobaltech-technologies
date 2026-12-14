import { useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { isHexColor, normalizeHexColor, suggestLogoPalette } from '../../../lib/branding-colors'
import { DEFAULT_LENDING_BRANDING, type LendingBranding } from '../shared/branding'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'

type Props = {
  institutionId: string
  userRole: string
  branding: LendingBranding
  onChange: (next: LendingBranding) => void
  cardClass: string
}

const fonts = ['Plus Jakarta Sans','Inter','Manrope','Nunito','Poppins','Lato','Roboto','DM Sans','Open Sans']
const field = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500'

export default function LendingBrandingSettings({ institutionId, userRole, branding, onChange, cardClass }: Props) {
  const [draft,setDraft] = useState<LendingBranding>(branding || DEFAULT_LENDING_BRANDING)
  const [saving,setSaving] = useState(false)
  const [uploading,setUploading] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [pendingDeletePath,setPendingDeletePath] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const canManage = userRole === 'director'

  function patch<K extends keyof LendingBranding>(key: K, value: LendingBranding[K]) {
    setDraft(current => ({...current,[key]:value}))
  }
  const colorsValid = isHexColor(draft.primary_color) && isHexColor(draft.secondary_color) && isHexColor(draft.accent_color)
  function updateHex(key: 'primary_color'|'secondary_color'|'accent_color', value: string) {
    patch(key,value.toUpperCase())
  }
  function normalizeHex(key: 'primary_color'|'secondary_color'|'accent_color') {
    const value=draft[key]
    if (/^#?[0-9a-fA-F]{3}$/.test(value) || /^#?[0-9a-fA-F]{6}$/.test(value)) patch(key,normalizeHexColor(value))
  }

  async function save() {
    if (!canManage || !colorsValid) return
    setSaving(true);setError('');setNotice('')
    const {data:auth}=await supabase.auth.getUser()
    const payload={institution_id:institutionId,...draft,updated_by:auth.user?.id ?? null,updated_at:new Date().toISOString()}
    const {data:existing,error:lookupError}=await supabase.from('lending_branding').select('institution_id').eq('institution_id',institutionId).maybeSingle()
    if(lookupError){setError(lookupError.message);setSaving(false);return}
    const result=existing
      ? await supabase.from('lending_branding').update(payload).eq('institution_id',institutionId).select('institution_id').maybeSingle()
      : await supabase.from('lending_branding').insert(payload).select('institution_id').maybeSingle()
    if(result.error) setError(result.error.message)
    else if(!result.data) setError('Branding was not saved. Only this institution’s director can change its identity.')
    else {if(pendingDeletePath) await supabase.storage.from('lending-branding').remove([pendingDeletePath]);setPendingDeletePath(null);onChange(draft);setNotice('Company branding saved. It now applies to this institution’s workspace.')}
    setSaving(false)
  }

  async function uploadLogo(file?: File) {
    if(!file || !canManage) return
    setError('');setNotice('')
    const allowed=['image/png','image/jpeg','image/webp','image/svg+xml']
    if(!allowed.includes(file.type)){setError('Choose a PNG, JPG, WEBP or SVG image.');return}
    if(file.size>2*1024*1024){setError('Logo files must be 2 MB or smaller.');return}
    setUploading(true)
    const extension=file.name.split('.').pop()?.toLowerCase() || 'png'
    const path= institutionId + '/logo-' + Date.now() + '.' + extension
    const {error:uploadError}=await supabase.storage.from('lending-branding').upload(path,file,{contentType:file.type,upsert:false,cacheControl:'3600'})
    if(uploadError){setError(uploadError.message);setUploading(false);return}
    const {data}=supabase.storage.from('lending-branding').getPublicUrl(path)
    let palette = null
    let paletteMessage = ''
    try { palette = await suggestLogoPalette(file) } catch (paletteError) { paletteMessage = paletteError instanceof Error ? paletteError.message : 'Automatic colour detection was unavailable.' }
    if(draft.logo_path) setPendingDeletePath(draft.logo_path)
    const next={...draft,logo_url:data.publicUrl,logo_path:path,...(palette || {})}
    setDraft(next);onChange(next)
    setUploading(false)
    setNotice(palette ? 'Logo uploaded. We suggested primary, secondary and accent colours from the logo. Review or edit the hex codes, then save.' : 'Logo uploaded. '+paletteMessage+' Enter your colours manually, then save.')
  }

  async function removeLogo() {
    if(!canManage)return
    const oldPath=draft.logo_path
    const next={...draft,logo_url:null,logo_path:null}
    setDraft(next);onChange(next)
    if(oldPath) setPendingDeletePath(oldPath)
    setNotice('Logo removal is pending. Save company branding to confirm it.')
  }

  return <section className={cardClass+' mt-5'}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-bold">Company branding</h3><p className="mt-1 text-sm text-slate-500">Set the identity displayed throughout this lending institution’s workspace and branded documents.</p></div>
      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{canManage?'Director access':'View only'}</span>
    </div>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="mt-5 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
      <div className="rounded-2xl border border-dashed border-slate-300 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Company logo</p>
        <div className="mt-3 grid min-h-36 place-items-center rounded-xl bg-slate-50 p-4">
          {draft.logo_url?<img src={draft.logo_url} alt="Company logo preview" className="max-h-24 max-w-full object-contain"/>:<div className="text-center"><ImagePlus className="mx-auto text-slate-400" size={30}/><p className="mt-2 text-sm text-slate-500">No company logo uploaded</p></div>}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" disabled={!canManage||uploading} onChange={e=>{void uploadLogo(e.target.files?.[0]);e.currentTarget.value=''}}/>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!canManage||uploading} onClick={()=>fileRef.current?.click()} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{uploading?'Uploading…':'Upload logo'}</button>
          {draft.logo_url&&<button type="button" disabled={!canManage||uploading} onClick={()=>void removeLogo()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 disabled:opacity-50"><Trash2 size={15}/> Remove</button>}
        </div>
        <p className="mt-2 text-xs text-slate-400">PNG, JPG, WEBP or SVG · maximum 2 MB.</p>
      </div>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {([['Primary colour','primary_color'],['Secondary colour','secondary_color'],['Accent colour','accent_color']] as const).map(([label,key])=><label key={key} className="text-xs font-bold">{label}<div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 p-2"><input type="color" aria-label={label+' picker'} disabled={!canManage} value={isHexColor(draft[key])?draft[key]:'#2563EB'} onChange={e=>patch(key,e.target.value.toUpperCase())} className="h-9 w-10 cursor-pointer border-0 bg-transparent disabled:cursor-not-allowed"/><input type="text" aria-label={label+' hexadecimal code'} disabled={!canManage} value={draft[key]} onChange={e=>updateHex(key,e.target.value)} onBlur={()=>normalizeHex(key)} maxLength={7} spellCheck={false} placeholder="#2563EB" className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs uppercase outline-none focus:border-primary-400"/>{isHexColor(draft[key])?<span className="text-emerald-600">✓</span>:<span className="text-rose-600">!</span>}</div></label>)}
        </div>
        {!colorsValid&&<p className="text-xs text-rose-600">Enter valid six-digit hexadecimal codes (for example, #2563EB) for all three colours before saving.</p>}
        <label className="block text-xs font-bold">Typography / font family<select className={field} disabled={!canManage} value={draft.font_family} onChange={e=>patch('font_family',e.target.value)}>{fonts.map(font=><option key={font} value={font}>{font}</option>)}</select></label>
        <fieldset disabled={!canManage}><legend className="text-xs font-bold">Interface corner style</legend><div className="mt-2 grid grid-cols-3 gap-2">{([['rounded','Rounded'],['soft','Soft'],['square','Square']] as const).map(([value,label])=><label key={value} className={'cursor-pointer rounded-xl border p-3 text-center text-sm font-semibold '+(draft.corner_style===value?'border-primary-500 bg-primary-50 text-primary-700':'border-slate-200 text-slate-600')}><input className="sr-only" type="radio" name="lending-corner-style" checked={draft.corner_style===value} onChange={()=>patch('corner_style',value)}/>{label}</label>)}</div></fieldset>
        <div className="rounded-xl border border-slate-200 p-4" style={{background:draft.secondary_color,color:'#fff',fontFamily:draft.font_family}}>
          <div className="flex items-center gap-3">{draft.logo_url&&<img src={draft.logo_url} alt="" className="h-10 max-w-24 object-contain"/>}<div><p className="text-xs font-semibold opacity-80">LIVE PREVIEW</p><p className="font-bold">Your company workspace</p></div></div>
          <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-lg px-3 py-2 text-xs font-bold" style={{background:draft.primary_color}}>Primary action</span><span className="rounded-lg px-3 py-2 text-xs font-bold text-slate-900" style={{background:draft.accent_color}}>Accent highlight</span></div>
        </div>
        {!canManage&&<p className="text-xs text-slate-500">Only the institution director can change company branding.</p>}
        {canManage&&<button type="button" disabled={saving||uploading||!colorsValid} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving?<Loader2 className="animate-spin" size={16}/>:null}{saving?'Saving…':'Save company branding'}</button>}
      </div>
    </div>
  </section>
}
