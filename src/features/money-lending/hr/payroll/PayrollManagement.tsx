import { useState, type FormEvent } from 'react'
import { money } from '../../shared/utils/format'

type Props = {
  card: string; input: string; staff: any[]; runs: any[]; busy: string | boolean
  onCreate: (form: { period_start: string; period_end: string; pay_date: string; currency_code: string }) => void
  onApprove: (run: any) => void
  onPay: (run: any, method: string, reference: string) => void
}
export default function PayrollManagement({ card, input, staff, runs, busy, onCreate, onApprove, onPay }: Props) {
  const [form,setForm] = useState({ period_start: new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10), period_end: new Date(new Date().getFullYear(),new Date().getMonth()+1,0).toISOString().slice(0,10), pay_date: new Date().toISOString().slice(0,10), currency_code: 'UGX' })
  const [method,setMethod] = useState('bank')
  const [reference,setReference] = useState('')
  const eligible = staff.filter(person => person.active && Number(person.salary_amount) > 0 && String(person.salary_currency || 'UGX').toUpperCase() === form.currency_code)
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (form.period_end < form.period_start) return; onCreate(form) }
  return <section className={card + ' mt-5'}>
    <div><h3 className="font-bold">Payroll & salary processing</h3><p className="text-xs text-slate-500">Prepare a salary run from employee salary records, review totals, approve and record payment.</p></div>
    <form onSubmit={submit} className="mt-4 rounded-xl bg-slate-50 p-4">
      <h4 className="font-semibold">Prepare payroll run</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-bold">Period start<input required type="date" className={input} value={form.period_start} onChange={e => setForm(v => ({...v,period_start:e.target.value}))}/></label>
        <label className="text-xs font-bold">Period end<input required type="date" min={form.period_start} className={input} value={form.period_end} onChange={e => setForm(v => ({...v,period_end:e.target.value}))}/></label>
        <label className="text-xs font-bold">Payment date<input required type="date" className={input} value={form.pay_date} onChange={e => setForm(v => ({...v,pay_date:e.target.value}))}/></label>
        <label className="text-xs font-bold">Currency<select className={input} value={form.currency_code} onChange={e => setForm(v => ({...v,currency_code:e.target.value}))}><option value="UGX">UGX</option><option value="USD">USD</option><option value="KES">KES</option><option value="TZS">TZS</option></select></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{eligible.length} active employees with a {form.currency_code} salary record · Base salaries only; allowances and deductions can be entered in a later payroll adjustment step.</p><button disabled={Boolean(busy) || !eligible.length} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Create draft payroll</button></div>
    </form>
    {runs.length ? <div className="mt-4 space-y-4">{runs.map(run => <article key={run.id} className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="font-bold">{run.period_start} to {run.period_end} · {run.currency_code}</h4><p className="mt-1 text-xs capitalize text-slate-500">Status: {run.status} · Payment date: {run.pay_date || 'Not set'}</p></div><div className="text-right"><p className="text-xs text-slate-500">Net payroll</p><p className="text-lg font-extrabold">{money(Number(run.net_total),run.currency_code)}</p></div></div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4"><div className="rounded-lg bg-slate-50 p-2"><span className="text-xs text-slate-500">Employees</span><p className="font-bold">{run.items?.length || 0}</p></div><div className="rounded-lg bg-slate-50 p-2"><span className="text-xs text-slate-500">Gross</span><p className="font-bold">{money(Number(run.gross_total),run.currency_code)}</p></div><div className="rounded-lg bg-slate-50 p-2"><span className="text-xs text-slate-500">Deductions</span><p className="font-bold">{money(Number(run.deductions_total),run.currency_code)}</p></div><div className="rounded-lg bg-slate-50 p-2"><span className="text-xs text-slate-500">Net</span><p className="font-bold">{money(Number(run.net_total),run.currency_code)}</p></div></div>
      {run.items?.length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-500"><tr><th className="p-2">Employee</th><th className="p-2">Base salary</th><th className="p-2">Allowances</th><th className="p-2">Deductions</th><th className="p-2">Net pay</th></tr></thead><tbody>{run.items.map((item:any) => <tr key={item.id} className="border-t"><td className="p-2 font-semibold">{item.employee_name}<div className="font-normal text-slate-500">{item.employee_number || item.role_title || ''}</div></td><td className="p-2">{money(Number(item.base_salary),run.currency_code)}</td><td className="p-2">{money(Number(item.allowances),run.currency_code)}</td><td className="p-2">{money(Number(item.deductions),run.currency_code)}</td><td className="p-2 font-bold">{money(Number(item.net_pay),run.currency_code)}</td></tr>)}</tbody></table></div> : null}
      {run.status === 'draft' && <button type="button" disabled={busy === run.id} onClick={() => onApprove(run)} className="mt-3 rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white">Approve payroll</button>}
      {run.status === 'approved' && <div className="mt-3 flex flex-wrap items-end gap-2"><label className="text-xs font-bold">Payment method<select className={input} value={method} onChange={e => setMethod(e.target.value)}><option value="bank">Bank</option><option value="mobile_money">Mobile money</option><option value="cash">Cash</option><option value="other">Other</option></select></label><label className="text-xs font-bold">Payment reference<input className={input} value={reference} onChange={e => setReference(e.target.value)} placeholder="Transaction / voucher reference"/></label><button type="button" disabled={busy === run.id} onClick={() => onPay(run,method,reference)} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white">Record payroll paid</button></div>}
      {run.status === 'paid' && <p className="mt-3 text-xs font-semibold text-emerald-700">Paid {run.paid_at ? new Date(run.paid_at).toLocaleString() : ''}</p>}
    </article>)}</div> : <p className="py-8 text-center text-sm text-slate-500">No payroll runs have been prepared.</p>}
    <p className="mt-3 text-xs text-slate-500">Payroll uses the salary and currency recorded on each employee profile. It does not calculate statutory PAYE, NSSF or other legal deductions automatically; configure and verify those amounts before payment.</p>
  </section>
}
