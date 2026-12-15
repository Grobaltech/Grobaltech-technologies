import { useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabase'
import { money } from '../shared/utils/format'

type Props={loan:any;institutionId:string;installments:any[];repayments:any[];branches:any[];onBack:()=>void;onRepayment:()=>void;onStatement:()=>void}
export default function LendingLoanDetails({loan,institutionId,installments,repayments,branches,onBack,onRepayment,onStatement}:Props){
 const [guarantors,setGuarantors]=useState<any[]>([])
 const [guarantorError,setGuarantorError]=useState('')
 useEffect(()=>{
  let active=true
  async function loadGuarantors(){
   const {data,error}=await supabase.from('lending_loan_guarantors').select('id,full_name,phone,alternative_phone,national_id,relationship,occupation,district,address,verification_status,notes').eq('institution_id',institutionId).eq('loan_id',loan.id).order('created_at')
   if(!active)return
   if(error)setGuarantorError(error.message)
   else setGuarantors(data||[])
  }
  void loadGuarantors()
  return()=>{active=false}
 },[institutionId,loan.id])
 const schedule=installments.filter(x=>x.loan_id===loan.id)
 const payments=repayments.filter(x=>x.loan_id===loan.id)
 const borrower=loan.borrower||{}
 const today=new Date().toISOString().slice(0,10)
 const overdue=schedule.filter(x=>x.status!=='paid'&&x.due_date<today).reduce((sum,x)=>sum+Math.max(0,Number(x.principal_due)+Number(x.interest_due)+Number(x.penalty_amount)-Number(x.amount_paid)),0)
 const fields=[['Product',loan.product?.name||'—'],['Branch',branches.find(x=>x.id===loan.branch_id)?.name||'Head office'],['Application date',loan.applied_on||'—'],['Disbursement date',loan.disbursed_at?new Date(loan.disbursed_at).toLocaleDateString():'Not disbursed'],['Due date',loan.due_date||'—'],['Purpose',loan.purpose||'—'],['Disbursement method',loan.disbursement_method||'—'],['Reference',loan.disbursement_reference||'—']]
 const borrowerFields=[['Full name',borrower.full_name],['Primary contact',borrower.phone],['Alternative contact',borrower.alternative_phone],['Email',borrower.email],['National ID / NIN',borrower.national_id],['Date of birth',borrower.date_of_birth],['Occupation',borrower.occupation],['Employer / business',borrower.employer],['Monthly income',borrower.monthly_income?money(Number(borrower.monthly_income),loan.currency_code):'—'],['District',borrower.district],['Residential address',borrower.address]]
 return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
  <button onClick={onBack} className="mb-5 text-sm font-bold text-primary-700">← Back to loan register</button>
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Individual loan account</p><h3 className="mt-1 text-2xl font-extrabold">{loan.application_number||loan.id.slice(0,8)}</h3><p className="mt-1 text-sm text-slate-500">{borrower.full_name||'Borrower'} · {borrower.phone||'No phone number'}</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold capitalize">{loan.status?.replaceAll('_',' ')}</span></div>
  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Principal',money(Number(loan.principal),loan.currency_code)],['Outstanding',money(Number(loan.outstanding_balance),loan.currency_code)],['Overdue',money(overdue,loan.currency_code)],['Total due',money(Number(loan.total_due),loan.currency_code)]].map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-lg font-extrabold">{value}</p></div>)}</div>
  <div className="mt-5 rounded-xl border p-4"><h4 className="font-bold">Borrower details</h4><dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{borrowerFields.map(([k,v])=><div key={k} className="border-b border-slate-100 pb-2 text-sm"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-1 break-words font-semibold">{v||'—'}</dd></div>)}</dl></div>
  <div className="mt-5 rounded-xl border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold">Loan guarantors</h4><span className="text-xs text-slate-500">{guarantors.length} recorded</span></div>{guarantorError&&<p role="alert" className="mt-3 text-sm text-rose-600">{guarantorError}</p>}{guarantors.length?<div className="mt-3 grid gap-3 md:grid-cols-2">{guarantors.map((g,index)=><article key={g.id} className="rounded-xl bg-slate-50 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Guarantor {index+1}</p><h5 className="mt-1 font-bold">{g.full_name}</h5></div><span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold capitalize">{g.verification_status}</span></div><dl className="mt-3 grid grid-cols-2 gap-3 text-sm">{[['Primary contact',g.phone],['Alternative contact',g.alternative_phone],['National ID',g.national_id],['Relationship',g.relationship],['Occupation',g.occupation],['District',g.district],['Address',g.address]].map(([label,value])=><div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 break-words font-medium">{value||'—'}</dd></div>)}</dl>{g.notes&&<p className="mt-3 border-t pt-2 text-sm text-slate-600">{g.notes}</p>}</article>)}</div>:!guarantorError&&<p className="mt-3 text-sm text-slate-500">No guarantors have been recorded against this loan yet.</p>}</div>
  <div className="mt-5 rounded-xl border p-4"><h4 className="font-bold">Loan information</h4><dl className="mt-3 grid gap-3 sm:grid-cols-2">{fields.map(([k,v])=><div key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-sm"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl></div>
  <div className="mt-5 grid gap-4 lg:grid-cols-2"><div className="rounded-xl border p-4"><h4 className="font-bold">Repayment schedule</h4><div className="mt-3 space-y-2">{schedule.map(x=><div key={x.id} className="flex flex-wrap justify-between gap-2 border-b pb-2 text-sm"><span>#{x.installment_no} · {x.due_date}</span><span className="font-semibold">{money(Number(x.principal_due)+Number(x.interest_due)+Number(x.penalty_amount),loan.currency_code)}</span><span className="text-xs capitalize text-slate-500">{x.status}</span></div>)}{!schedule.length&&<p className="text-sm text-slate-500">No repayment schedule is available.</p>}</div></div>
  <div className="rounded-xl border p-4"><h4 className="font-bold">Payment history</h4><div className="mt-3 space-y-2">{payments.map(x=><div key={x.id} className="flex flex-wrap justify-between gap-2 border-b pb-2 text-sm"><span>{x.paid_at?new Date(x.paid_at).toLocaleString():'—'}</span><span className="font-semibold">{money(Number(x.amount),loan.currency_code)}</span><span className="text-xs text-slate-500">{x.method||'—'} · {x.receipt_number||'—'}</span></div>)}{!payments.length&&<p className="text-sm text-slate-500">No repayments have been recorded.</p>}</div></div></div>
  <div className="mt-5 flex flex-wrap gap-2"><button onClick={onRepayment} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Record repayment</button><button onClick={onStatement} className="rounded-xl border px-4 py-2.5 text-sm font-bold">Print loan statement</button></div>
 </section>
}
