export type LogoPalette = {
  primary_color: string
  secondary_color: string
  accent_color: string
}

const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))
const toHex = (r: number, g: number, b: number) =>
  '#' + [r,g,b].map(value => clamp(value).toString(16).padStart(2,'0')).join('').toUpperCase()

function rgbToHsl(r: number, g: number, b: number) {
  const red=r/255, green=g/255, blue=b/255
  const max=Math.max(red,green,blue), min=Math.min(red,green,blue)
  const delta=max-min
  let h=0
  if(delta) {
    if(max===red) h=((green-blue)/delta)%6
    else if(max===green) h=(blue-red)/delta+2
    else h=(red-green)/delta+4
    h*=60
    if(h<0)h+=360
  }
  const l=(max+min)/2
  const s=delta===0?0:delta/(1-Math.abs(2*l-1))
  return {h,s,l}
}
function hueDistance(a:number,b:number) {
  const diff=Math.abs(a-b)%360
  return Math.min(diff,360-diff)
}
function darken(hex:string,factor:number) {
  const rgb=hex.slice(1).match(/.{2}/g)?.map(part=>parseInt(part,16)) || [70,35,120]
  return toHex(rgb[0]*factor,rgb[1]*factor,rgb[2]*factor)
}
export function isHexColor(value:string) {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim())
}
export function normalizeHexColor(value:string) {
  const trimmed=value.trim()
  if(/^#[0-9a-fA-F]{3}$/.test(trimmed)) return '#'+trimmed.slice(1).split('').map(char=>char+char).join('').toUpperCase()
  if(/^[0-9a-fA-F]{6}$/.test(trimmed)) return '#'+trimmed.toUpperCase()
  return trimmed.toUpperCase()
}
export async function suggestLogoPalette(file:File):Promise<LogoPalette> {
  const bitmap=await createImageBitmap(file)
  try {
    const canvas=document.createElement('canvas')
    const size=64
    canvas.width=size; canvas.height=size
    const context=canvas.getContext('2d',{willReadFrequently:true})
    if(!context) throw new Error('Your browser could not read the logo colours.')
    const scale=Math.min(size/bitmap.width,size/bitmap.height)
    const width=Math.max(1,Math.round(bitmap.width*scale))
    const height=Math.max(1,Math.round(bitmap.height*scale))
    context.clearRect(0,0,size,size)
    context.drawImage(bitmap,(size-width)/2,(size-height)/2,width,height)
    const pixels=context.getImageData(0,0,size,size).data
    const buckets=new Map<string,{r:number;g:number;b:number;count:number;saturation:number;lightness:number;hue:number}>()
    for(let i=0;i<pixels.length;i+=4){
      const alpha=pixels[i+3]
      if(alpha<100)continue
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
      const hsl=rgbToHsl(r,g,b)
      if(hsl.l>0.94 || (hsl.l<0.07 && hsl.s<0.45))continue
      const qr=Math.round(r/16),qg=Math.round(g/16),qb=Math.round(b/16)
      const key=qr+':'+qg+':'+qb
      const current=buckets.get(key)
      if(current){current.r+=r;current.g+=g;current.b+=b;current.count++;current.saturation+=hsl.s;current.lightness+=hsl.l;current.hue+=hsl.h}
      else buckets.set(key,{r,g,b,count:1,saturation:hsl.s,lightness:hsl.l,hue:hsl.h})
    }
    const candidates=[...buckets.values()].map(item=>{
      const r=item.r/item.count,g=item.g/item.count,b=item.b/item.count
      const saturation=item.saturation/item.count,lightness=item.lightness/item.count
      return {hex:toHex(r,g,b),hue:item.hue/item.count,saturation,lightness,score:item.count*(0.45+saturation*1.5)}
    }).sort((a,b)=>b.score-a.score)
    if(!candidates.length) throw new Error('No usable colours were detected. You can enter your brand colours manually.')
    const primary=candidates.find(item=>item.saturation>0.22 && item.lightness>0.12 && item.lightness<0.88) || candidates[0]
    const accent=candidates.find(item=>item.hex!==primary.hex && hueDistance(item.hue,primary.hue)>38 && item.saturation>0.2 && item.lightness>0.12 && item.lightness<0.9)
      || candidates.find(item=>item.hex!==primary.hex && Math.abs(item.lightness-primary.lightness)>0.22)
      || candidates.find(item=>item.hex!==primary.hex)
    const dark=candidates.filter(item=>item.hex!==primary.hex && item.lightness<0.38).sort((a,b)=>a.lightness-b.lightness)[0]
    return {
      primary_color:primary.hex,
      secondary_color:dark?.hex || darken(primary.hex,0.42),
      accent_color:accent?.hex || toHex(255, Math.max(80,Math.round(primary.lightness*255)), 110),
    }
  } finally {
    bitmap.close()
  }
}
