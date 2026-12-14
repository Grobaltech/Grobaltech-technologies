import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import LendingBrandingSettings from './LendingBrandingSettings'
import LendingPublicWebsiteSettings from './LendingPublicWebsiteSettings'
import type { LendingBranding } from '../shared/branding'

type Props = {
 institution: { id: string; name: string; slug: string; status: string } | null
 userRole: string
 cardClass: string
 branding: LendingBranding
 onBrandingChange: (next: LendingBranding) => void
}

type RecognitionBasis = 'accrual' | 'cash'

export default function LendingSettings({ institution, userRole, cardClass, branding, onBrandingChange }: Props) {
 const [basis, setBasis] = useState<RecognitionBasis>('accrual')
 const [savedBasis, setSavedBasis] = useState<RecognitionBasis>('accrual')
 const [loading, setLoading] = useState(true)
 const [saving, setSaving] = useState(false)
 const [error, setError] = useState('')
 const [message, setMessage] = useState('')
 const canManageAccounting = userRole === 'director'

 useEffect(() => {
  let active = true
  async function loadAccountingSettings() {
   if (!institution) { setLoading(false); return }
   setLoading(true)
   setError('')
   const { data, error: queryError } = await supabase
    .from('lending_accounting_settings')
    .select('interest_recognition_basis')
    .eq('institution_id', institution.id)
    .maybeSingle()
   if (!active) return
   if (queryError) setError(queryError.message)
   else {
    const current = data?.interest_recognition_basis === 'cash' ? 'cash' : 'accrual'
    setBasis(current)
    setSavedBasis(current)
   }
   setLoading(false)
  }
  void loadAccountingSettings()
  return () => { active = false }
 }, [institution?.id])

 async function saveAccountingSettings() {
  if (!institution || !canManageAccounting || basis === savedBasis) return
  setSaving(true)
  setError('')
  setMessage('')
  const { data, error: saveError } = await supabase
   .from('lending_accounting_settings')
   .update({ interest_recognition_basis: basis, updated_by: (await supabase.auth.getUser()).data.user?.id ?? null, updated_at: new Date().toISOString() })
   .eq('institution_id', institution.id)
   .select('interest_recognition_basis')
   .maybeSingle()
  if (saveError) setError(saveError.message)
  else if (!data) setError('The setting was not updated. Confirm that you are the director of this institution and that its settings record exists.')
  else {
   const current = data.interest_recognition_basis === 'cash' ? 'cash' : 'accrual'
   setBasis(current)
   setSavedBasis(current)
   setMessage('Accounting preference saved for this institution.')
  }
  setSaving(false)
 }

 return <section className={cardClass + ' mt-5'}>
  <div>
   <h3 className="font-bold">Institution settings</h3>
   <p className="text-xs text-slate-500">Workspace identity and institution-specific accounting preferences</p>
  </div>
  {institution ? <>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Institution name</p><p className="mt-1 font-semibold">{institution.name}</p></div>
    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Workspace slug</p><p className="mt-1 font-semibold">{institution.slug}</p></div>
    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Institution status</p><p className="mt-1 font-semibold capitalize">{institution.status}</p></div>
    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Your lending role</p><p className="mt-1 font-semibold capitalize">{String(userRole || 'not assigned').replaceAll('_',' ')}</p></div>
   </div>
   <LendingBrandingSettings institutionId={institution.id} userRole={userRole} branding={branding} onChange={onBrandingChange} cardClass="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" />
   <LendingPublicWebsiteSettings institutionId={institution.id} userRole={userRole} cardClass="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" />
   <div className="mt-6 border-t border-slate-200 pt-5">
    <h4 className="font-bold">Interest income recognition</h4>
    <p className="mt-1 text-sm text-slate-500">Choose how this institution recognises loan interest in its accounting records. This preference belongs only to {institution.name}.</p>
    {loading ? <p className="mt-4 text-sm text-slate-500">Loading accounting preference…</p> : <div className="mt-4 grid gap-3 md:grid-cols-2">
     <label className={'cursor-pointer rounded-xl border p-4 ' + (basis === 'accrual' ? 'border-primary-500 bg-primary-50' : 'border-slate-200 bg-white') + (!canManageAccounting ? ' opacity-75' : '')}>
      <span className="flex items-center gap-2 font-semibold"><input type="radio" name="interest-recognition" value="accrual" checked={basis === 'accrual'} disabled={!canManageAccounting} onChange={() => setBasis('accrual')} /> Accrual basis</span>
      <span className="mt-2 block text-sm text-slate-600">Recognise interest income when it becomes due under the repayment schedule, even if the borrower has not paid yet.</span>
     </label>
     <label className={'cursor-pointer rounded-xl border p-4 ' + (basis === 'cash' ? 'border-primary-500 bg-primary-50' : 'border-slate-200 bg-white') + (!canManageAccounting ? ' opacity-75' : '')}>
      <span className="flex items-center gap-2 font-semibold"><input type="radio" name="interest-recognition" value="cash" checked={basis === 'cash'} disabled={!canManageAccounting} onChange={() => setBasis('cash')} /> Cash basis</span>
      <span className="mt-2 block text-sm text-slate-600">Recognise interest income only when the institution actually receives the payment.</span>
     </label>
    </div>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    {!canManageAccounting && <p className="mt-3 text-xs text-slate-500">Only this institution’s director can change its accounting preference. Other staff can view the current setting.</p>}
    {canManageAccounting && <div className="mt-4 flex flex-wrap items-center gap-3">
     <button type="button" disabled={loading || saving || basis === savedBasis} onClick={() => void saveAccountingSettings()} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Saving…' : 'Save accounting preference'}</button>
     <span className="text-xs text-slate-500">Changes apply to future accounting recognition; existing posted entries are not rewritten.</span>
    </div>}
   </div>
  </> : <p className="py-6 text-sm text-slate-500">Institution details are unavailable.</p>}
  <p className="mt-4 text-xs text-slate-500">Institution identity and membership permissions are centrally managed. Changes to ownership, access roles, and institution status must go through the authorised administration workflow.</p>
 </section>
}
