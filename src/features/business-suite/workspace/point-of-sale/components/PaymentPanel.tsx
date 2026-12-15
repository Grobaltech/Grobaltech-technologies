import { CreditCard, LockKeyhole } from 'lucide-react'
import { pointOfSalePaymentMethods } from '../config/pointOfSale'

export default function PaymentPanel() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <CreditCard className="h-5 w-5 text-primary-700" />
        <h3 className="font-bold text-slate-900">Payment</h3>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {pointOfSalePaymentMethods.map((method) => (
          <button
            key={method.value}
            type="button"
            disabled
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-400"
            title="Payment processing will be enabled after the transaction workflow is connected"
          >
            {method.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white opacity-50"
      >
        <LockKeyhole className="h-4 w-4" /> Complete sale
      </button>
      <p className="mt-2 text-center text-xs text-slate-500">Checkout is safely disabled until transaction storage and permissions are verified.</p>
    </section>
  )
}
