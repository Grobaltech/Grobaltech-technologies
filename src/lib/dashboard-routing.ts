import { supabase } from './supabase'

export type DashboardDestination =
  | { path: '/platform'; kind: 'platform'; role: 'super_admin' | 'platform_admin' }
  | { path: '/schools/dashboard'; kind: 'school'; memberships: Array<{ school_id: string; role: string }> }
  | { path: '/schools/status'; kind: 'applicant' }
  | { path: '/schools/register'; kind: 'new' }

export async function resolveDashboardDestination(userId: string): Promise<DashboardDestination> {
  const { data: platformAdmin, error: platformError } = await supabase
    .from('platform_admins')
    .select('role,active')
    .eq('user_id', userId)
    .maybeSingle()

  if (platformError) throw platformError
  if (platformAdmin?.active) {
    return {
      path: '/platform',
      kind: 'platform',
      role: platformAdmin.role === 'super_admin' ? 'super_admin' : 'platform_admin',
    }
  }

  const { data: memberships, error: membershipError } = await supabase
    .from('school_members')
    .select('school_id,role')
    .eq('user_id', userId)
    .eq('active', true)

  if (membershipError) throw membershipError
  if (memberships?.length) {
    return {
      path: '/schools/dashboard',
      kind: 'school',
      memberships: memberships.map(item => ({ school_id: item.school_id, role: item.role })),
    }
  }

  const { data: application, error: applicationError } = await supabase
    .from('school_applications')
    .select('id')
    .eq('applicant_user_id', userId)
    .limit(1)
    .maybeSingle()

  if (applicationError) throw applicationError
  return application ? { path: '/schools/status', kind: 'applicant' } : { path: '/schools/register', kind: 'new' }
}
