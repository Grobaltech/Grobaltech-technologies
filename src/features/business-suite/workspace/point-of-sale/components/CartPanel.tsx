import { ShoppingCart } from 'lucide-react'

export default function CartPanel() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900">Current sale</h3>
          <p className="mt-1 text-sm text-slate-500">Items added to this checkout</p>
        </div>
        <ShoppingCart className="h-5 w-5 text-primary-700" />
      </div>
      <div className="mt-5 flex min-h-36 flex-col items-center justify-center rounded-xl bg-slate-50 px-4 text-center">
        <ShoppingCart className="h-8 w-8 text-slate-300" />
        <p className="mt-3 text-sm font-semibold text-slate-700">Your cart is empty</p>
        <p className="mt-1 text-xs text-slate-500">Items will appear here when the catalogue is connected.</p>
      </div>
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Subtotal</span><span>—</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
          <span>Tax</span><span>—</span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900">
          <span>Total</span><span>—</span>
        </div>
      </div>
    </section>
  )
}
