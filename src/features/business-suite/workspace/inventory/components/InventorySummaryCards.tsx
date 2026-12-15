import { AlertTriangle, Boxes, PackageCheck, PackageX } from 'lucide-react'
import { BusinessSuiteMetricCard } from '../../../components'

const cards = [
  { label: 'Catalogue items', value: 'Not connected', note: 'Awaiting product records', Icon: Boxes },
  { label: 'Items in stock', value: 'Not available', note: 'Requires stock ledger', Icon: PackageCheck },
  { label: 'Low stock items', value: 'Not available', note: 'Requires reorder levels', Icon: AlertTriangle },
  { label: 'Out of stock', value: 'Not available', note: 'Requires stock balances', Icon: PackageX },
]

export default function InventorySummaryCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => <BusinessSuiteMetricCard key={card.label} {...card} />)}
    </div>
  )
}
