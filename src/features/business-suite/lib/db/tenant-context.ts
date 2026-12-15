import { getBusinessSuiteDb, type BusinessSuiteDb } from './pool';
import { getMyBusinessSuiteMemberships } from '../../shared/services/businessSuiteMembershipService';
import type { BusinessSuiteTenantContext } from '../../shared/types/businessSuite';
import type { BusinessSuiteMemberRole } from '../../shared/types/businessSuiteAccess';

export interface BusinessSuiteTenantAccess {
  userId: string;
  tenant: BusinessSuiteTenantContext;
  role: BusinessSuiteMemberRole;
  isOwner: boolean;
}

async function resolveTenantAccess(tenantId: string): Promise<BusinessSuiteTenantAccess | null> {
  const db = getBusinessSuiteDb();
  const { data: auth, error: authError } = await db.auth.getUser();
  if (authError) throw new Error('Unable to verify the Grobaltech session.');
  if (!auth.user) return null;

  const { data: owned, error: ownerError } = await db
    .from('grobaltech_tenants')
    .select('id, owner_user_id, company_name, slug')
    .eq('id', tenantId)
    .eq('owner_user_id', auth.user.id)
    .eq('feature_key', 'business_suite')
    .eq('status', 'active')
    .maybeSingle();

  if (ownerError) throw new Error('Unable to verify Business Suite workspace ownership.');
  if (owned) {
    return {
      userId: auth.user.id,
      tenant: { tenantId: owned.id, tenantSlug: owned.slug, companyName: owned.company_name, featureKey: 'business_suite' },
      role: 'owner',
      isOwner: true,
    };
  }

  const memberships = await getMyBusinessSuiteMemberships();
  const membership = memberships.find((entry) => entry.tenantId === tenantId && entry.active);
  if (!membership) return null;

  return {
    userId: auth.user.id,
    tenant: membership.tenant,
    role: membership.role,
    isOwner: false,
  };
}

/**
 * Runs work with a verified active Business Suite tenant context.
 * Supabase RLS independently enforces the same tenant membership in PostgreSQL.
 */
export async function withTenant<T>(
  tenantId: string,
  callback: (db: BusinessSuiteDb, access: BusinessSuiteTenantAccess) => Promise<T>,
): Promise<T> {
  const access = await resolveTenantAccess(tenantId);
  if (!access) throw new Error('BUSINESS_SUITE_WORKSPACE_ACCESS_REQUIRED');
  return callback(getBusinessSuiteDb(), access);
}

/**
 * Supabase Data API requests are not wrapped in arbitrary client transactions.
 * Use a SECURITY INVOKER/appropriately guarded database RPC for atomic workflows.
 */
export async function withTenantTransaction<T>(
  _tenantId: string,
  _callback: (db: BusinessSuiteDb, access: BusinessSuiteTenantAccess) => Promise<T>,
): Promise<T> {
  throw new Error('Supabase client transactions are not supported. Move this workflow into a tenant-guarded PostgreSQL RPC.');
}

/** Client-side cross-tenant RLS bypass is intentionally unavailable. */
export async function withoutTenant<T>(
  _callback: (db: BusinessSuiteDb) => Promise<T>,
): Promise<T> {
  throw new Error('Cross-tenant access is restricted to trusted platform server workflows.');
}

export { resolveTenantAccess as resolveBusinessSuiteTenantAccess };
