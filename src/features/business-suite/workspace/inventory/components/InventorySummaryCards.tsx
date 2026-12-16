import { useEffect, useState } from 'react'
import { AlertTriangle, Boxes, PackageCheck, PackageX } from 'lucide-react'
import { BusinessSuiteMetricCard } from '../../../components'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { getInventorySummary } from '../services/inventoryService'

export default function InventorySummaryCards({ workspace }: { workspace: BusinessSuiteTenantContext }) {
  const [summary,setSummary]=useState<{catalogueCount:number;inStock:number;lowStock:number;outOfStock:number}|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void getInventorySummary(workspace).then(data=>{if(active)setSummary(data)}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Unable to load inventory summary.')})
    return ()=>{active=false}
  },[workspace.tenantId])
  const cards=[
    {label:'Catalogue items',value:summary?.catalogueCount.toLocaleString()??'—',note:'Active products and services',Icon:Boxes},
    {label:'Items in stock',value:summary?.inStock.toLocaleString()??'—',note:'Tracked products with a balance',Icon:PackageCheck},
    {label:'Low stock items',value:summary?.lowStock.toLocaleString()??'—',note:'At or below configured minimum',Icon:AlertTriangle},
    {label:'Out of stock',value:summary?.outOfStock.toLocaleString()??'—',note:'Tracked products with zero balance',Icon:PackageX},
  ]
  return <div>{error&&<p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card=><BusinessSuiteMetricCard key={card.label} {...card}/>)}</div></div>
}
