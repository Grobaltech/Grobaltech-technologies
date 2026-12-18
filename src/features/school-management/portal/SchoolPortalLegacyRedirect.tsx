import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'

type Audience = 'parent' | 'student'

export default function SchoolPortalLegacyRedirect({ audience }: { audience: Audience }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [message, setMessage] = useState('Taking you to your school portal…')

  useEffect(() => {
    let active = true
    async function resolve() {
      try {
        const { data: auth } = await supabase.auth.getUser()
        if (!auth.user) {
          navigate('/schools/login', { replace: true })
          return
        }
        let schoolId = params.get('schoolId') || ''
        if (!schoolId && audience === 'parent') {
          const { data } = await supabase.from('guardians').select('school_id').eq('auth_user_id', auth.user.id).limit(1).maybeSingle()
          schoolId = data?.school_id || ''
        }
        if (!schoolId && audience === 'student') {
          const { data } = await supabase.from('students').select('school_id').eq('auth_user_id', auth.user.id).limit(1).maybeSingle()
          schoolId = data?.school_id || ''
        }
        if (!schoolId) throw new Error('No school is linked to this portal account yet.')
        const { data: school, error } = await supabase.from('schools').select('slug').eq('id', schoolId).is('deleted_at', null).maybeSingle()
        if (error) throw error
        if (!school?.slug) throw new Error('The linked school address could not be found.')
        if (active) navigate('/school/' + encodeURIComponent(school.slug) + '/portal/' + (audience === 'parent' ? 'parents' : 'students'), { replace: true })
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Unable to resolve your school portal.')
      }
    }
    void resolve()
    return () => { active = false }
  }, [audience, navigate, params])

  return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-center"><div className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><p className="text-sm font-semibold text-slate-700">{message}</p><Link className="mt-4 inline-block text-sm font-bold text-blue-700" to="/schools/login">Return to school login</Link></div></main>
}
