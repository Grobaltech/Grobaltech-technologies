import { supabase } from '../../../../lib/supabase'
import type { Borrower } from '../../shared/types'

export type CreateBorrowerInput = {
  institutionId: string
  userId: string
  branchId: string
  fullName: string
  phone: string
  email: string
  nationalId: string
  dateOfBirth: string
  sex: string
  occupation: string
  employer: string
  monthlyIncome: string
  district: string
  address: string
  nextOfKinName: string
  nextOfKinPhone: string
  nextOfKinRelation: string
}

/** Reads only borrower records belonging to the active institution. */
export async function listBorrowers(institutionId: string) {
  const { data, error } = await supabase
    .from('lending_borrowers')
    .select('id,borrower_number,full_name,phone,email,district,branch_id,kyc_status')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
  return { data: (data || []) as Borrower[], error }
}

/** Creates a pending-KYC borrower under the supplied institution. */
export async function createBorrower(input: CreateBorrowerInput) {
  const { error } = await supabase.from('lending_borrowers').insert({
    institution_id: input.institutionId,
    branch_id: input.branchId || null,
    full_name: input.fullName.trim(),
    phone: input.phone.trim(),
    email: input.email.trim() || null,
    national_id: input.nationalId.trim() || null,
    date_of_birth: input.dateOfBirth || null,
    sex: input.sex || null,
    occupation: input.occupation.trim() || null,
    employer: input.employer.trim() || null,
    monthly_income: input.monthlyIncome ? Number(input.monthlyIncome) : null,
    district: input.district.trim() || null,
    address: input.address.trim() || null,
    next_of_kin: input.nextOfKinName ? {
      name: input.nextOfKinName,
      phone: input.nextOfKinPhone,
      relationship: input.nextOfKinRelation,
    } : {},
    kyc_status: 'pending',
    created_by: input.userId,
  })
  return { error }
}
