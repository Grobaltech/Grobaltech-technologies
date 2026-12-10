type Props={value:string;className?:string}
const CODE39:Record<string,string>={
 '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
 '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
 'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
 'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
 'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
 'P':'nnwnwnnwn','Q':'nnnnnnwwn','R':'wnnnnnwnw','S':'nnwnnnwnw','T':'nnnnwnwnw',
 'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'www nn nnn'.replaceAll(' ',''),'X':'nwnnwnnnw',
 'Y':'wwn nwnnnn'.replaceAll(' ',''),'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnwnnn',
 ' ':'nwwnnnwnn','$':'nwnwnwnnn','/':'nwnwnnnwn','+':'nwnnnwnwn','%':'nnnwnwnwn',
 '*':'nwnnwnwnn'
}
export default function Code39Barcode({value,className}:Props){
 const serial=value.toUpperCase().replace(/[^0-9A-Z. $\/ +%-]/g,'')
 const encoded='*'+(serial||'REPORT')+'*'
 let cursor=8
 const bars:Array<{x:number;width:number}>=[]
 for(const character of encoded){
  const pattern=CODE39[character]||CODE39['-']
  for(let index=0;index<pattern.length;index++){
   const width=pattern[index]==='w'?3:1
   if(index%2===0)bars.push({x:cursor,width})
   cursor+=width
  }
  cursor+=1
 }
 const width=cursor+8
 return <svg className={className||'h-12 w-full'} viewBox={`0 0 ${width} 48`} role="img" aria-label={`Code 39 barcode for ${serial}`} preserveAspectRatio="xMidYMid meet">
  <rect x="0" y="0" width={width} height="48" fill="#fff"/>
  {bars.map((bar,index)=><rect key={index} x={bar.x} y="2" width={bar.width} height="34" fill="#111"/>)}
  <text x={width/2} y="45" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="#111">{serial}</text>
 </svg>
}
