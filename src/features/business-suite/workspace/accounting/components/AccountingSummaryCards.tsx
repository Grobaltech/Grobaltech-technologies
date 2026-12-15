import { BookOpen, Landmark, ReceiptText, Scale } from 'lucide-react'
import { BusinessSuiteMetricCard } from '../../../components'

const cards = [
  { label: 'Chart of accounts', Icon: BookOpen, value: 'Not connected', note: 'Account balances will appear after ledger setup.' },
  { label: 'Cash & bank', Icon: Landmark, value: 'Not connected', note: 'No financial account balances are being assumed.' },
  { label: 'Pending journals', Icon: Scale, value: 'Not available', note: 'Approval queue requires journal permissions.' },
  { label: 'Expenses', Icon: ReceiptText, value: 'Not connected', note: 'No expense totals have been fabricated.' },
]

export default function AccountingSummaryCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => <BusinessSuiteMetricCard key={card.label} {...card} />)}
    </div>
  )
}
