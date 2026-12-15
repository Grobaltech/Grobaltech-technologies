/**
 * Edge-safe tenant lookup facade.
 *
 * The legacy implementation called a Next.js API route and used process.env.
 * This version accepts a repository adapter so the React app can use the
 * central Supabase client without hard-coding an unverified tenant table.
 */
import { TenantCache } from '../../../lib/platform/cache/tenant-cache';

export interface BusinessSuiteTenantRef { id: string; slug: string }
export interface TenantLookupRepository {
  findTenantBySlug(slug: string): Promise<BusinessSuiteTenantRef | null>;
}

export class EdgeDB {
  private readonly cache: TenantCache;
  private readonly repository: TenantLookupRepository;
  constructor(repository: TenantLookupRepository) {
    this.repository = repository;
    this.cache = new TenantCache();
  }

  async getTenantBySlug(slug: string): Promise<BusinessSuiteTenantRef | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return null;
    const cached = this.cache.get(normalized);
    if (cached) return cached;
    try {
      const tenant = await this.repository.findTenantBySlug(normalized);
      if (tenant) this.cache.set(normalized, tenant);
      return tenant;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[BusinessSuite EdgeDB] Tenant lookup failed for slug="${normalized}":`, message);
      return null;
    }
  }
}
