import { supabase } from '../../../../lib/supabase'

export type CreateLoanApplicationInput = {
  institutionId: string
  userId: string
  branchId: string
  borrowerId: string
  productId: string
  principal: number
  currencyCode: string
  interestAmount: number
  totalDue: number
  appliedOn: string
  dueDate: string
  purpose: string
}

/** Lists institution-scoped loan applications with borrower and product summaries. */
export async function listLoanApplications(institutionId: string) {
  const { data, error } = await supabase
    .from('lending_loans')
    .select('id,branch_id,application_number,borrower_id,product_id,principal,currency_code,interest_amount,total_due,amount_paid,outstanding_balance,applied_on,due_date,status,purpose,decision_note,disbursed_at,disbursement_method,disbursement_reference,created_at,borrower:lending_borrowers(full_name,phone,email,national_id,date_of_birth,occupation,employer,monthly_income,district,address,borrower_number),product:lending_loan_products(name,repayment_frequency,term_days)')
    .eq('institution_id', institutionId)
    .order('created_at', { ascending: false })
  return { data: data || [], error }
}

/** Creates a pending application; approval and disbursement remain separate actions. */
export async function createLoanApplication(input: CreateLoanApplicationInput) {
  const { error } = await supabase.from('lending_loans').insert({
    institution_id: input.institutionId,
    branch_id: input.branchId || null,
    borrower_id: input.borrowerId,
    product_id: input.productId,
    principal: input.principal,
    currency_code: input.currencyCode,
    interest_amount: input.interestAmount,
    fees_amount: 0,
    total_due: input.totalDue,
    amount_paid: 0,
    outstanding_balance: input.totalDue,
    applied_on: input.appliedOn,
    due_date: input.dueDate,
    status: 'pending',
    channel: 'manual',
    purpose: input.purpose.trim() || null,
    application_data: { submitted_from: 'institution_workspace' },
    created_by: input.userId,
  })
  return { error }
}

/** Performs a guarded institution-scoped decision on an application awaiting review. */
export async function decideLoanApplication(
  institutionId: string,
  userId: string,
  loanId: string,
  decision: 'approved' | 'rejected',
  note: string | null,
) {
  const { error } = await supabase
    .from('lending_loans')
    .update({
      status: decision,
      decision_note: note,
      approved_by: decision === 'approved' ? userId : null,
      approved_at: decision === 'approved' ? new Date().toISOString() : null,
    })
    .eq('id', loanId)
    .eq('institution_id', institutionId)
    .in('status', ['pending', 'inspected'])
  return { error }
}
