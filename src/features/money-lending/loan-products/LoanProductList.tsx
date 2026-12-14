import type { Product } from '../shared/types'
import { money } from '../shared/utils/format'

type Props = {
  products: Product[]
  busy: string | boolean
  cardClass: string
  onToggle: (product: Product) => void
  onEdit: (product: Product) => void
}

export default function LoanProductList({ products, busy, cardClass, onToggle, onEdit }: Props) {
  return (
    <section className={cardClass + ' mt-5'}>
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Institution loan products</h3>
        <span className="text-xs text-slate-500">{products.filter((product) => product.active).length} active</span>
      </div>
      {products.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="p-3">Product</th><th className="p-3">Amount range</th><th className="p-3">Term</th>
                <th className="p-3">Interest</th><th className="p-3">Repayment</th><th className="p-3">Status</th><th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-t">
                  <td className="p-3 font-semibold">{product.name}</td>
                  <td className="p-3">{money(product.min_amount, product.currency_code)} – {money(product.max_amount, product.currency_code)}</td>
                  <td className="p-3">{product.term_days} days</td>
                  <td className="p-3">{product.interest_method==='fixed_fee' ? money(product.interest_rate,product.currency_code)+' fixed fee' : product.interest_rate+'% · '+product.interest_method.replaceAll('_', ' ')}</td>
                  <td className="p-3 capitalize">{product.repayment_frequency === 'bullet' ? 'At end of term' : product.repayment_frequency === 'biweekly' ? 'Fortnightly' : product.repayment_frequency}</td>
                  <td className="p-3 capitalize">{product.active ? 'Active' : 'Inactive'}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2"><button type="button" onClick={() => onEdit(product)} className="rounded-lg border border-primary-200 px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50">Edit</button><button type="button" disabled={busy === product.id} onClick={() => onToggle(product)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">
                      {busy === product.id ? 'Saving…' : product.active ? 'Deactivate' : 'Activate'}
                    </button></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-10 text-center">
          <p className="font-semibold">No loan products configured</p>
          <p className="mt-1 text-sm text-slate-500">Create a product to enable loan applications.</p>
        </div>
      )}
    </section>
  )
}
