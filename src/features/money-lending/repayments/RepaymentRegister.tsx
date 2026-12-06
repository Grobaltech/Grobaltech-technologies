import { money } from '../shared/utils/format'

type Props = { repayments: any[]; cardClass: string; onPrintReceipt: (receipt: any) => void }

export default function RepaymentRegister({ repayments, cardClass, onPrintReceipt }: Props) {
  return (
    <section className={cardClass + ' mt-5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Repayment register & receipts</h3>
        <span className="text-xs text-slate-500">Latest 100 payments</span>
      </div>
      {repayments.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="p-3">Receipt</th><th className="p-3">Borrower</th><th className="p-3">Loan application</th><th className="p-3">Amount</th><th className="p-3">Method</th><th className="p-3">Reference</th><th className="p-3">Paid on</th><th className="p-3">Print</th></tr></thead>
            <tbody>{repayments.map((receipt) => (
              <tr key={receipt.id} className="border-t">
                <td className="p-3 font-semibold">{receipt.receipt_number || '—'}</td>
                <td className="p-3">{receipt.loan?.borrower?.full_name || '—'}</td>
                <td className="p-3">{receipt.loan?.application_number || '—'}</td>
                <td className="p-3">{money(Number(receipt.amount), receipt.loan?.currency_code || 'UGX')}</td>
                <td className="p-3 capitalize">{String(receipt.method).replaceAll('_', ' ')}</td>
                <td className="p-3">{receipt.provider_reference || '—'}</td>
                <td className="p-3">{new Date(receipt.paid_at).toLocaleString()}</td>
                <td className="p-3"><button onClick={() => onPrintReceipt(receipt)} className="rounded-lg border px-2 py-1 text-xs font-semibold">Print receipt</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="py-8 text-center text-sm text-slate-500">No repayments have been recorded yet. Once a loan is disbursed, record collections from its loan application row.</div>}
    </section>
  )
}
