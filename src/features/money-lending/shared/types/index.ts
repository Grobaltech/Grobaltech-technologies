export type Institution = { id: string; name: string; slug: string; status: string }

export type Borrower = {
  id: string
  borrower_number: string | null
  full_name: string
  phone: string
  email: string | null
  district: string | null
  branch_id: string | null
  kyc_status: string
}

export type Product = {
  id: string
  name: string
  description?: string | null
  min_amount: number
  max_amount: number
  currency_code: string
  term_days: number
  interest_method: string
  interest_rate: number
  repayment_frequency: string
  grace_period_days: number
  late_fee_type: string
  late_fee_value: number
  active: boolean
}
