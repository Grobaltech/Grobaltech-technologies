import type { User } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'

export type SchoolCategory = 'nursery_primary' | 'secondary'

export type SchoolApplicationDraft = {
  school_category: SchoolCategory
  school_name: string
  school_slug: string
  contact_name: string
  contact_phone: string
  contact_email: string
  country: string
  district: string
  address: string
  domain_type: 'subdomain' | 'custom'
  desired_subdomain: string | null
  custom_domain: string | null
}

export function slugifySchoolName(value: string) {
  return value.toLowerCase().trim()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function getSchoolApplicationDraft(user: User): SchoolApplicationDraft | null {
  const value = user.user_metadata?.school_application
  if (!value || typeof value !== 'object') return null
  const draft = value as Partial<SchoolApplicationDraft>
  if (
    !draft.school_name || !draft.school_slug || !draft.contact_name ||
    !draft.contact_phone || !draft.contact_email ||
    (draft.domain_type !== 'subdomain' && draft.domain_type !== 'custom')
  ) return null
  return {
    school_name: draft.school_name,
    school_category: ['nursery_primary', 'secondary'].includes(String(draft.school_category)) ? draft.school_category as SchoolCategory : 'nursery_primary',
    school_slug: draft.school_slug,
    contact_name: draft.contact_name,
    contact_phone: draft.contact_phone,
    contact_email: draft.contact_email,
    country: draft.country || 'Uganda',
    district: draft.district || '',
    address: draft.address || '',
    domain_type: draft.domain_type,
    desired_subdomain: draft.domain_type === 'subdomain' ? (draft.desired_subdomain || draft.school_slug) : null,
    custom_domain: draft.domain_type === 'custom' ? (draft.custom_domain || '') : null,
  }
}

/** Submit only applicant-owned data. Review fields and school membership are server-controlled. */
export async function submitSchoolApplication(userId: string, draft: SchoolApplicationDraft) {
  const { data: existing, error: lookupError } = await supabase
    .from('school_applications')
    .select('id,status,school_id,school_slug')
    .eq('applicant_user_id', userId)
    .in('status', ['pending', 'approved'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (lookupError) return { data: null, error: lookupError }
  if (existing) return { data: existing, error: null }

  const { data, error } = await supabase
    .from('school_applications')
    .insert({ applicant_user_id: userId, ...draft })
    .select('id,status,school_id,school_slug')
    .single()

  return { data, error }
}
