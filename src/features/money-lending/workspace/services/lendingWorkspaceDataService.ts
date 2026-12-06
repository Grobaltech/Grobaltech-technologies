import { supabase } from '../../../../lib/supabase'
import { listBorrowers } from '../../borrowers/services/borrowerService'
import { listLoanApplications } from '../../loan-applications/services/loanApplicationService'

/** Loads the institution-scoped datasets required by the lending workspace modules. */
export async function loadLendingWorkspaceData(institutionId: string) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()
  const attendanceFrom = new Date()
  attendanceFrom.setDate(attendanceFrom.getDate() - 90)

  const [
    borrowerResult, productResult, loanResult, repaymentResult, monthlyResult,
    scheduleResult, followupResult, expenseResult, branchResult, staffResult,
    jobResult, departmentResult, attendanceResult, payrollResult,
  ] = await Promise.all([
    listBorrowers(institutionId),
    supabase.from('lending_loan_products').select('id,name,min_amount,max_amount,currency_code,term_days,interest_method,interest_rate,repayment_frequency,grace_period_days,late_fee_type,late_fee_value,active').eq('institution_id', institutionId).order('name'),
    listLoanApplications(institutionId),
    supabase.from('lending_repayments').select('id,loan_id,amount,method,provider,provider_reference,receipt_number,paid_at,note,loan:lending_loans(application_number,currency_code,borrower:lending_borrowers(full_name,phone,borrower_number))').eq('institution_id', institutionId).order('paid_at', { ascending: false }).limit(1000),
    supabase.from('lending_repayments').select('amount,loan:lending_loans(currency_code)').eq('institution_id', institutionId).gte('paid_at', monthStart).lt('paid_at', nextMonth),
    supabase.from('lending_loan_installments').select('id,loan_id,installment_no,due_date,principal_due,interest_due,penalty_amount,amount_paid,status,loan:lending_loans(application_number,currency_code,borrower:lending_borrowers(full_name,phone))').eq('institution_id', institutionId).order('due_date'),
    supabase.from('lending_collection_followups').select('id,loan_id,installment_id,assigned_to,followup_date,channel,outcome,notes,status,created_at,loan:lending_loans(application_number,borrower:lending_borrowers(full_name,phone))').eq('institution_id', institutionId).order('followup_date', { ascending: true }).limit(150),
    supabase.from('lending_expenses').select('id,expense_date,branch_id,category,description,payee,amount,currency_code,payment_method,payment_reference,receipt_url,status,notes,created_by,approved_by,approved_at,paid_by,paid_at,created_at').eq('institution_id', institutionId).order('expense_date', { ascending: false }).limit(1000),
    supabase.from('lending_branches').select('id,name,branch_code,district,address,phone,email,active,opened_on,manager_staff_id').eq('institution_id', institutionId).order('name'),
    supabase.from('lending_staff_profiles').select('id,user_id,branch_id,department_id,employee_number,job_title,full_name,phone,email,role,employment_status,employment_type,start_date,contract_start_date,contract_end_date,salary_amount,salary_currency,salary_frequency,active').eq('institution_id', institutionId).order('full_name'),
    supabase.from('lending_job_applications').select('id,branch_id,full_name,email,phone,position_applied,experience_years,education_level,district,address,resume_url,application_date,interview_date,status,interview_notes,reviewer_notes,hired_staff_id').eq('institution_id', institutionId).order('application_date', { ascending: false }),
    supabase.from('lending_departments').select('id,name,code,description,manager_staff_id,active').eq('institution_id', institutionId).order('name'),
    supabase.from('lending_staff_attendance').select('id,staff_id,attendance_date,status,check_in_at,check_out_at,notes').eq('institution_id', institutionId).gte('attendance_date', attendanceFrom.toISOString().slice(0, 10)).order('attendance_date', { ascending: false }),
    supabase.from('lending_payroll_runs').select('id,period_start,period_end,pay_date,currency_code,status,gross_total,deductions_total,net_total,payment_method,payment_reference,notes,paid_at,created_at,items:lending_payroll_items(id,employee_name,employee_number,role_title,base_salary,allowances,deductions,net_pay,payment_reference,payment_method,paid_at)').eq('institution_id', institutionId).order('created_at', { ascending: false }).limit(24),
  ])

  return {
    borrowers: borrowerResult, products: productResult, loans: loanResult,
    repayments: repaymentResult, monthlyCollected: monthlyResult,
    installments: scheduleResult, followups: followupResult, expenses: expenseResult,
    branches: branchResult, staff: staffResult, jobApplications: jobResult,
    departments: departmentResult, attendance: attendanceResult, payrollRuns: payrollResult,
  }
}
