import { supabase } from '../../../../lib/supabase'

export type SchoolOperationalConfig = {
  locale?: { country_code?: string; timezone?: string; currency?: string; language?: string }
  school_profile?: Record<string, unknown>
  academics?: Record<string, any>
  finance?: Record<string, any>
  attendance?: Record<string, any>
  timetable?: Record<string, any>
  boarding?: Record<string, any>
  transport?: Record<string, any>
  staff?: Record<string, any>
  modules?: Record<string, any>
  ai?: Record<string, any>
  notes?: Record<string, any>
  website?: Record<string, any>
  integrations?: Record<string, any>
  [key: string]: any
}

export async function loadSchoolOperationalConfig(schoolId: string): Promise<SchoolOperationalConfig> {
  if (!schoolId) throw new Error('A school workspace is required to load operational settings.')
  const { data, error } = await supabase
    .from('school_operational_settings')
    .select('settings')
    .eq('school_id', schoolId)
    .maybeSingle()
  if (error) throw error
  return (data?.settings || {}) as SchoolOperationalConfig
}
