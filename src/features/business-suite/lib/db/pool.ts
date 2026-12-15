import { isSupabaseConfigured, supabase } from '../../../../lib/supabase';

/**
 * Reuses Grobaltech's single authenticated Supabase client.
 * No Node pg pool, DATABASE_URL, service-role key, or parallel connection pool.
 */
export type BusinessSuiteDb = typeof supabase;

export function getBusinessSuiteDb(): BusinessSuiteDb {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured for this Grobaltech deployment.');
  }
  return supabase;
}
