import { supabase } from '../../../../lib/supabase'
import type { Institution } from '../types'

export type LendingWorkspaceIdentity = {
  userId: string
  role: string
  institution: Institution | null
  unauthenticated: boolean
  error: string | null
  staffProfile: { id: string; branch_id: string | null; full_name: string; job_title: string | null; role: string | null } | null
  branchName: string | null
}

/** Resolves the signed-in user's active institution membership before tenant data is loaded. */
export async function loadLendingWorkspaceIdentity(institutionSlug?: string): Promise<LendingWorkspaceIdentity> {
  const { data: auth, error: authError } = await supabase.auth.getUser()
  if (authError) return { userId: '', role: '', institution: null, unauthenticated: false, error: authError.message, staffProfile: null, branchName: null }
  if (!auth.user) return { userId: '', role: '', institution: null, unauthenticated: true, error: null, staffProfile: null, branchName: null }

  let institutionId: string | null = null
  if (institutionSlug) {
    const { data: site, error: siteError } = await supabase
      .from('lending_public_site_directory')
      .select('institution_id')
      .eq('slug', institutionSlug)
      .maybeSingle()
    if (siteError || !site) return { userId: auth.user.id, role: '', institution: null, unauthenticated: false, error: siteError?.message || 'Institution website not found.', staffProfile: null, branchName: null }
    institutionId = site.institution_id
  }

  let memberQuery = supabase.from('lending_members').select('institution_id,role').eq('user_id', auth.user.id).eq('active', true)
  if (institutionId) memberQuery = memberQuery.eq('institution_id', institutionId)
  const { data: member, error: memberError } = await memberQuery.limit(1).maybeSingle()
  if (memberError) return { userId: auth.user.id, role: '', institution: null, unauthenticated: false, error: memberError.message, staffProfile: null, branchName: null }
  if (!member) return { userId: auth.user.id, role: '', institution: null, unauthenticated: false, error: institutionSlug ? 'This account is not authorised to administer this institution.' : 'This account is not assigned to an active lending institution.', staffProfile: null, branchName: null }

  const { data: institution, error: institutionError } = await supabase
    .from('lending_institutions')
    .select('id,name,slug,status')
    .eq('id', member.institution_id)
    .maybeSingle()

  if (institutionError || !institution) return { userId: auth.user.id, role: member.role || '', institution: null, unauthenticated: false, error: institutionError?.message || 'Institution not found.', staffProfile: null, branchName: null }

  const role = member.role || ''
  const { data: staffProfile, error: staffError } = await supabase.from('lending_staff_profiles').select('id,branch_id,full_name,job_title,role').eq('institution_id', institution.id).eq('user_id', auth.user.id).eq('active', true).maybeSingle()
  if (staffError) return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: staffError.message, staffProfile: null, branchName: null }
  if (role === 'director') return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: null, staffProfile: staffProfile || null, branchName: null }
  if (!staffProfile) return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: 'Your active employee profile is not linked to this login. Please contact the institution director.', staffProfile: null, branchName: null }
  if (!staffProfile.branch_id) return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: 'Your employee profile has no branch assignment. Please contact the institution director.', staffProfile, branchName: null }
  const { data: branch, error: branchError } = await supabase.from('lending_branches').select('name').eq('institution_id', institution.id).eq('id', staffProfile.branch_id).eq('active', true).maybeSingle()
  if (branchError || !branch) return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: branchError?.message || 'Your assigned branch is unavailable. Please contact the institution director.', staffProfile, branchName: null }
  return { userId: auth.user.id, role, institution: institution as Institution, unauthenticated: false, error: null, staffProfile, branchName: branch.name }
}
