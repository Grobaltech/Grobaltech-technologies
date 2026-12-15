import { authWithCompany, type BusinessSuiteAuthContext } from '../auth/company-auth';
import { getBusinessSuiteDb, type BusinessSuiteDb } from './pool';
import { resolveBusinessSuiteTenantAccess, type BusinessSuiteTenantAccess } from './tenant-context';

export async function withAuthTenant<T>(
  tenantSlug: string,
  callback: (
    session: BusinessSuiteAuthContext,
    db: BusinessSuiteDb,
    access: BusinessSuiteTenantAccess,
  ) => Promise<T>,
): Promise<T | null> {
  const session = await authWithCompany(tenantSlug);
  if (!session) return null;
  const access = await resolveBusinessSuiteTenantAccess(session.tenantId);
  if (!access || access.userId !== session.userId) return null;
  return callback(session, getBusinessSuiteDb(), access);
}

export async function withAuthTenantTransaction<T>(
  _tenantSlug: string,
  _callback: (
    session: BusinessSuiteAuthContext,
    db: BusinessSuiteDb,
    access: BusinessSuiteTenantAccess,
  ) => Promise<T>,
): Promise<T | null> {
  throw new Error('Use a tenant-guarded PostgreSQL RPC for atomic authenticated workflows.');
}

export function isUnauthorized<T>(result: T | null): result is null {
  return result === null;
}
