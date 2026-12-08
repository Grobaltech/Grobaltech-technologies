import type { CSSProperties, ReactNode } from 'react'
type Props={themeId:string;style:CSSProperties;children:ReactNode}
export default function SchoolWebsiteShell({themeId,style,children}:Props){
 return <div data-school-theme={themeId} className="min-h-screen overflow-hidden bg-white text-slate-900" style={style}>{children}</div>
}
