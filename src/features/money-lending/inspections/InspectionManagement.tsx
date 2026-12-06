import type { FormEvent } from 'react'

type Inspection = { visit_location: string; identity_verified: boolean; residence_verified: boolean; income_verified: boolean; guarantor_contacted: boolean; estimated_income: string; findings: string; recommendation: string; recommended_amount: string }
type Props = { card: string; input: string; loan: any | null; inspection: Inspection; busy: any; onInspectionChange: (value: Inspection) => void; onSave: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void }

export default function InspectionManagement({ card, input, loan, inspection, busy, onInspectionChange, onSave, onCancel }: Props) {
  if (!loan) return null
  return (
    <form onSubmit={onSave} className={card + ' mt-5'}>
      <h3 className="text-lg font-extrabold">Field inspection · {loan.borrower?.full_name || 'Loan applicant'}</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold">Visit location<input className={input} value={inspection.visit_location} onChange={e => onInspectionChange({...inspection, visit_location:e.target.value})}/></label>
        <label className="text-xs font-bold">Estimated monthly income<input type="number" min="0" className={input} value={inspection.estimated_income} onChange={e => onInspectionChange({...inspection, estimated_income:e.target.value})}/></label>
        <label className="text-xs font-bold">Recommended amount<input type="number" min="0" className={input} value={inspection.recommended_amount} onChange={e => onInspectionChange({...inspection, recommended_amount:e.target.value})}/></label>
        <label className="text-xs font-bold">Recommendation<select className={input} value={inspection.recommendation} onChange={e => onInspectionChange({...inspection, recommendation:e.target.value})}><option value="approve">Recommend approval</option><option value="review">Further review</option><option value="decline">Recommend decline</option></select></label>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2">{([['identity_verified','Identity verified'],['residence_verified','Residence verified'],['income_verified','Income verified'],['guarantor_contacted','Guarantor contacted']] as const).map(([key,label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inspection[key]} onChange={e => onInspectionChange({...inspection,[key]:e.target.checked})}/>{label}</label>)}</div>
        <label className="text-xs font-bold sm:col-span-2">Findings and notes<textarea rows={3} className={input} value={inspection.findings} onChange={e => onInspectionChange({...inspection,findings:e.target.value})}/></label>
      </div>
      <div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy ? 'Saving…' : 'Save inspection'}</button><button type="button" onClick={onCancel} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div>
    </form>
  )
}
