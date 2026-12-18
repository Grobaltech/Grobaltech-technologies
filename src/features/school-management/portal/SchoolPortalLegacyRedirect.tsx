import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'

type Audience = 'parent' | 'student' | 'administrators' | 'teachers' | 'non-teaching'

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
        if (!schoolId && (audience === 'administrators' || audience === 'teachers' || audience === 'non-teaching')) {
          const { data: memberships } = await supabase.from('school_members').select('school_id,role').eq('user_id', auth.user.id).eq('active', true)
          const groups: Record<string,string[]> = {
            administrators: ['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies'],
            teachers: ['class_teacher','subject_teacher','teacher','general_teacher'],
            'non-teaching': ['bursar','assistant_bursar','registrar','secretary','assistant_secretary','librarian','assistant_librarian','boarding_master','assistant_boarding_master','transport_manager','driver','transport_attendant','storekeeper','procurement_officer','asset_manager','catering','sports','staff']
          }
          schoolId = memberships?.find(item => groups[audience].includes(item.role))?.school_id || ''
        }
        if (!schoolId) throw new Error('No school is linked to this portal account yet.')
        const { data: school, error } = await supabase.from('schools').select('slug').eq('id', schoolId).is('deleted_at', null).maybeSingle()
        if (error) throw error
        if (!school?.slug) throw new Error('The linked school address could not be found.')
        if (active) navigate('/school/' + encodeURIComponent(school.slug) + '/portal/' + (audience === 'parent' ? 'parents' : audience === 'student' ? 'students' : audience), { replace: true })
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Unable to resolve your school portal.')
      }
    }
    void resolve()
    return () => { active = false }
  }, [audience, navigate, params])

  return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-center"><div className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><p className="text-sm font-semibold text-slate-700">{message}</p><Link className="mt-4 inline-block text-sm font-bold text-blue-700" to="/schools/login">Return to school login</Link></div></main>
}
