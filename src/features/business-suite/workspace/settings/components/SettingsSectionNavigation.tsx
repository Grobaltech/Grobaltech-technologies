import { Building2, CalendarClock, CarFront, GitBranch, ReceiptText, SlidersHorizontal, Tags, ShieldCheck } from 'lucide-react'
import type { SettingsSectionKey } from '../types/settings'
import { settingsSections } from '../config/settings'
const icons = { company: Building2, regional: CalendarClock, business: CarFront, branches: GitBranch, receipt: ReceiptText, tax: Tags, efris: ShieldCheck, preferences: SlidersHorizontal }
export default function SettingsSectionNavigation({active,onSelect}:{active:SettingsSectionKey;onSelect:(key:SettingsSectionKey)=>void}) {
  return <nav aria-label="Settings sections" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{settingsSections.map(section=>{const Icon=icons[section.key];return <button type="button" key={section.key} onClick={()=>onSelect(section.key)} className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${active===section.key?'border-primary-300 bg-primary-50 text-primary-900':'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}><Icon className="mt-0.5 h-4 w-4 shrink-0"/><span><span className="block text-sm font-semibold">{section.label}</span><span className="mt-0.5 block text-xs leading-5 opacity-75">{section.description}</span></span></button>})}</nav>
}
