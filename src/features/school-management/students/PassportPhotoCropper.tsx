import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Check, RotateCcw, X, ZoomIn } from 'lucide-react'

type Props={file:File;onCancel:()=>void;onCrop:(file:File)=>void}
const OUTPUT_WIDTH=1600
const OUTPUT_HEIGHT=2000
const VIEW_WIDTH=320
const VIEW_HEIGHT=400

export default function PassportPhotoCropper({file,onCancel,onCrop}:Props){
 const [source,setSource]=useState('')
 const [zoom,setZoom]=useState(1)
 const [offset,setOffset]=useState({x:0,y:0})
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const drag=useRef<{x:number;y:number;ox:number;oy:number}|null>(null)
 const imageRef=useRef<HTMLImageElement>(null)
 const [natural,setNatural]=useState({width:0,height:0})
 useEffect(()=>{const url=URL.createObjectURL(file);setSource(url);setNatural({width:0,height:0});setZoom(1);setOffset({x:0,y:0});setError('');return()=>URL.revokeObjectURL(url)},[file])
 const baseScale=natural.width&&natural.height?Math.max(VIEW_WIDTH/natural.width,VIEW_HEIGHT/natural.height):1
 const renderedWidth=natural.width*baseScale*zoom
 const renderedHeight=natural.height*baseScale*zoom
 const clamp=(x:number,y:number,z=zoom)=>{
  const w=natural.width*baseScale*z,h=natural.height*baseScale*z
  return {x:Math.min((w-VIEW_WIDTH)/2,Math.max(-(w-VIEW_WIDTH)/2,x)),y:Math.min((h-VIEW_HEIGHT)/2,Math.max(-(h-VIEW_HEIGHT)/2,y))}
 }
 function startDrag(e:PointerEvent<HTMLDivElement>){e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,ox:offset.x,oy:offset.y}}
 function moveDrag(e:PointerEvent<HTMLDivElement>){if(!drag.current)return;setOffset(clamp(drag.current.ox+e.clientX-drag.current.x,drag.current.oy+e.clientY-drag.current.y))}
 function endDrag(){drag.current=null}
 function changeZoom(value:number){setZoom(value);setOffset(old=>clamp(old.x,old.y,value))}
 async function saveCrop(){
  const img=imageRef.current
  if(!img||!natural.width||!natural.height)return
  setBusy(true);setError('')
  try{
   const scale=renderedWidth/natural.width
   const left=(VIEW_WIDTH-renderedWidth)/2+offset.x
   const top=(VIEW_HEIGHT-renderedHeight)/2+offset.y
   const sx=Math.max(0,Math.min(natural.width-1,-left/scale))
   const sy=Math.max(0,Math.min(natural.height-1,-top/scale))
   const sw=Math.min(natural.width-sx,VIEW_WIDTH/scale)
   const sh=Math.min(natural.height-sy,VIEW_HEIGHT/scale)
   const canvas=document.createElement('canvas');canvas.width=OUTPUT_WIDTH;canvas.height=OUTPUT_HEIGHT
   const context=canvas.getContext('2d')
   if(!context)throw new Error('Your browser could not prepare the cropped photo.')
   context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high'
   context.drawImage(img,sx,sy,sw,sh,0,0,OUTPUT_WIDTH,OUTPUT_HEIGHT)
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not export the cropped photo.')),'image/webp',0.92))
   if(blob.type!=='image/webp')throw new Error('This browser could not export WebP. Please use a modern browser and try again.')
   if(blob.size>5*1024*1024)throw new Error('The cropped photo is still larger than 5 MB. Reduce zoom or choose a smaller source image.')
   onCrop(new File([blob],file.name.replace(/\.[^.]+$/,'')+'-passport.webp',{type:'image/webp',lastModified:Date.now()}))
  }catch(e){setError(e instanceof Error?e.message:'Unable to crop this photo.');setBusy(false)}
 }
 return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-3" role="dialog" aria-modal="true" aria-label="Crop learner passport photo">
  <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
   <div className="mb-3 flex items-center justify-between"><div><h3 className="text-lg font-black text-slate-900">Crop passport photo</h3><p className="text-xs text-slate-500">Drag to position the face; zoom to frame it.</p></div><button type="button" onClick={onCancel} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close cropper"><X size={20}/></button></div>
   <div className="relative mx-auto overflow-hidden rounded-xl bg-slate-100 touch-none" style={{width:'min(100%, 320px)',aspectRatio:'4 / 5'}} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
    {source&&<img ref={imageRef} src={source} alt="Photo crop preview" draggable={false} onLoad={e=>{const el=e.currentTarget;setNatural({width:el.naturalWidth,height:el.naturalHeight});setZoom(1);setOffset({x:0,y:0});setError('')}} onError={()=>setError('This image could not be opened. Try a JPG, PNG or WebP photo.')} className="pointer-events-none absolute max-w-none select-none" style={{width:renderedWidth,height:renderedHeight,left:'50%',top:'50%',transform:`translate(calc(-50% + ${offset.x}px),calc(-50% + ${offset.y}px))`}}/>}
    <div className="pointer-events-none relative h-full w-full border-2 border-white/90"><div className="absolute inset-x-0 top-1/3 border-t border-white/60"/><div className="absolute inset-x-0 top-2/3 border-t border-white/60"/><div className="absolute inset-y-0 left-1/3 border-l border-white/60"/><div className="absolute inset-y-0 left-2/3 border-l border-white/60"/></div>
   </div>
   <div className="mt-4 flex items-center gap-3"><ZoomIn size={17} className="text-slate-500"/><input aria-label="Photo zoom" className="w-full" type="range" min="1" max="3" step="0.01" value={zoom} onChange={e=>changeZoom(Number(e.target.value))}/><span className="w-12 text-right text-xs tabular-nums text-slate-500">{zoom.toFixed(1)}×</span></div>
   <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500"><span>Portrait output · 1600 × 2000 px · WebP 92%</span><button type="button" onClick={()=>{setZoom(1);setOffset({x:0,y:0})}} className="inline-flex items-center gap-1 font-semibold"><RotateCcw size={13}/> Reset</button></div>
   {error&&<p className="mt-3 text-sm text-red-600">{error}</p>}
   <div className="mt-4 flex gap-2"><button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">Cancel</button><button type="button" disabled={busy||!natural.width||!!error} onClick={()=>void saveCrop()} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Check size={16}/>{busy?'Preparing…':'Use cropped photo'}</button></div>
  </div>
 </div>
}
