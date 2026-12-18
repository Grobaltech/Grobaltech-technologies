import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { resolveDashboardDestination } from '../lib/dashboard-routing'

export default function DashboardRouter() {
  const [destination, setDestination] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function routeUser() {
      const { data, error: authError } = await supabase.auth.getUser()
      if (authError || !data.user) {
        if (active) setDestination('/schools/login')
        return
      }
      try {
        const [guardian, student] = await Promise.all([
          supabase.from('guardians').select('school_id').eq('auth_user_id', data.user.id).limit(1).maybeSingle(),
          supabase.from('students').select('school_id').eq('auth_user_id', data.user.id).limit(1).maybeSingle()
        ])
        const portalIdentity = guardian.data ? { schoolId: guardian.data.school_id, portal: 'parents' }
          : student.data ? { schoolId: student.data.school_id, portal: 'students' } : null
        if (portalIdentity) {
          const { data: school } = await supabase.from('schools').select('slug').eq('id', portalIdentity.schoolId).is('deleted_at', null).maybeSingle()
          if (school?.slug) {
            if (active) setDestination('/school/' + encodeURIComponent(school.slug) + '/portal/' + portalIdentity.portal)
            return
          }
        }
        const target = await resolveDashboardDestination(data.user.id)
        if (target.kind === 'school') {
          const first = target.memberships[0]
          const { data: school } = await supabase.from('schools').select('slug').eq('id', first.school_id).is('deleted_at', null).maybeSingle()
          if (school?.slug) {
            const adminRoles = ['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']
            const teacherRoles = ['class_teacher','subject_teacher','teacher','general_teacher']
            const portal = adminRoles.includes(first.role) ? 'administrators' : teacherRoles.includes(first.role) ? 'teachers' : 'non-teaching'
            if (active) setDestination('/school/' + encodeURIComponent(school.slug) + '/portal/' + portal)
            return
          }
        }
        if (active) setDestination(target.path)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to verify your account profile.')
      }
    }
    void routeUser()
    return () => { active = false }
  }, [])

  if (error) return <main className="min-h-screen grid place-items-center bg-slate-50 p-6"><p role="alert" className="max-w-lg rounded-2xl bg-red-50 p-5 text-sm text-red-700">{error}</p></main>
  if (!destination) return <main className="min-h-screen grid place-items-center bg-slate-50 text-slate-500">Checking your account profile…</main>
  return <Navigate to={destination} replace />
}
