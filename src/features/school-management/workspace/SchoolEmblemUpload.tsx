import { useRef, useState } from 'react'
import { ImagePlus, Upload, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Props = {
  schoolId: string
  logoUrl: string | null
  onUploaded: (url: string) => void
  onColorsSuggested?: (colors: [string, string, string]) => void
}

function hexColor(r:number,g:number,b:number){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('').toUpperCase()}

async function extractLogoPalette(file:File):Promise<[string,string,string]|null>{
  let objectUrl=''
  try{
    objectUrl=URL.createObjectURL(file)
    const image=new Image()
    image.src=objectUrl
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=96;canvas.height=96
    const context=canvas.getContext('2d',{willReadFrequently:true})
    if(!context)return null
    context.drawImage(image,0,0,96,96)
    const pixels=context.getImageData(0,0,96,96).data
    const buckets=new Map<string,{r:number;g:number;b:number;count:number}>()
    for(let i=0;i<pixels.length;i+=16){
      const alpha=pixels[i+3]
      if(alpha<180)continue
      const r=Math.round(pixels[i]/32)*32,g=Math.round(pixels[i+1]/32)*32,b=Math.round(pixels[i+2]/32)*32
      const max=Math.max(r,g,b),min=Math.min(r,g,b),light=(r+g+b)/3
      if(light>246||light<18)continue
      if(max-min<18&&light>205)continue
      const key=[r,g,b].join(',')
      const item=buckets.get(key)||{r,g,b,count:0}
      item.count++;buckets.set(key,item)
    }
    const candidates=[...buckets.values()].sort((x,y)=>y.count-x.count)
    if(!candidates.length)return null
    const primary=candidates[0]
    const secondary=[...candidates].sort((x,y)=>(x.r+x.g+x.b)-(y.r+y.g+y.b))[0]
    const accent=[...candidates].sort((x,y)=>{
      const sat=(v:{r:number;g:number;b:number})=>Math.max(v.r,v.g,v.b)-Math.min(v.r,v.g,v.b)
      return sat(y)*y.count-sat(x)*x.count
    })[0]
    return [hexColor(primary.r,primary.g,primary.b),hexColor(secondary.r,secondary.g,secondary.b),hexColor(accent.r,accent.g,accent.b)]
  }catch{return null}
  finally{if(objectUrl)URL.revokeObjectURL(objectUrl)}
}

export default function SchoolEmblemUpload({ schoolId, logoUrl, onUploaded, onColorsSuggested }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function uploadEmblem(file?: File) {
    if (!file) return
    setError('')
    setMessage('')
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      setError('Choose a PNG, JPG, WEBP or SVG image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('The emblem must be 5 MB or smaller.')
      return
    }
    setUploading(true)
    try {
      const suggestedPalette=await extractLogoPalette(file)
      const extension = file.name.split('.').pop()?.toLowerCase() || 'png'
      const path = `${schoolId}/emblem-${Date.now()}.${extension}`
      const { error: uploadError } = await supabase.storage.from('school-emblems').upload(path, file, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      })
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('school-emblems').getPublicUrl(path)
      const url = data.publicUrl
      const { error: saveError } = await supabase.from('school_branding').upsert({
        school_id: schoolId,
        logo_url: url,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'school_id' })
      if (saveError) throw saveError
      onUploaded(url)
      if(suggestedPalette)onColorsSuggested?.(suggestedPalette)
      setMessage(suggestedPalette?'School emblem uploaded. Suggested brand colours have been applied; review them and save your identity.':'School emblem uploaded and saved. You can choose your brand colours below.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload the school emblem.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {logoUrl ? <img src={logoUrl} alt="Current school emblem" className="h-full w-full object-contain p-1"/> : <ImagePlus size={28} className="text-slate-400"/>}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-extrabold text-slate-900">School emblem / logo</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">Upload the official emblem for this school. It will be used in the school's identity wherever the logo is supported.</p>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={event => void uploadEmblem(event.target.files?.[0])}/>
        <button type="button" disabled={uploading} onClick={() => inputRef.current?.click()} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--school-primary)] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
          <Upload size={14}/>{uploading ? 'Uploading…' : logoUrl ? 'Change emblem' : 'Upload emblem'}
        </button>
      </div>
    </div>
    {message && <p role="status" className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14}/>{message}</p>}
    {error && <p role="alert" className="mt-3 text-xs font-semibold text-red-700">{error}</p>}
    <p className="mt-2 text-[11px] text-slate-400">PNG, JPG, WEBP or SVG · Maximum 5 MB. Only school leadership can upload or change the emblem.</p>
  </section>
}
