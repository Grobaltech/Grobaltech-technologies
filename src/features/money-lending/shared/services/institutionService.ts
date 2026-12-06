import { supabase } from '../../../../lib/supabase'
import type { Institution } from '../types'

export type LendingWorkspaceIdentity = {
  userId: string
  role: string
  institution: Institution | null
  unauthenticated: boolean
  error: string | null
}

/** Resolves the signed-in user's active institution membership before tenant data is loaded. */
export async function loadLendingWorkspaceIdentity(): Promise<LendingWorkspaceIdentity> {
  const { data: auth, error: authError } = await supabase.auth.getUser()
  if (authError) return { userId: '', role: '', institution: null, unauthenticated: false, error: authError.message }
  if (!auth.user) return { userId: '', role: '', institution: null, unauthenticated: true, error: null }

  const { data: member, error: memberError } = await supabase
    .from('lending_members')
    .select('institution_id,role')
    .eq('user_id', auth.user.id)
    .eq('active', true)
    .limit(1)
    .maybeSingle()

  if (memberError) return { userId: auth.user.id, role: '', institution: null, unauthenticated: false, error: memberError.message }
  if (!member) return { userId: auth.user.id, role: '', institution: null, unauthenticated: false, error: 'This account is not assigned to an active lending institution.' }

  const { data: institution, error: institutionError } = await supabase
    .from('lending_institutions')
    .select('id,name,slug,status')
    .eq('id', member.institution_id)
    .maybeSingle()

  if (institutionError || !institution) {
    return { userId: auth.user.id, role: member.role || '', institution: null, unauthenticated: false, error: institutionError?.message || 'Institution not found.' }
  }

  return { userId: auth.user.id, role: member.role || '', institution: institution as Institution, unauthenticated: false, error: null }
}
