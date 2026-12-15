/**
 * Short-lived in-memory cache for platform tenant resolution.
 *
 * This cache is process/edge-isolate local. It is an optimization only:
 * callers must always be able to resolve a tenant from the authoritative
 * Supabase tenant registry when an entry is missing or expires.
 */

export interface CachedTenant {
  id: string
  slug: string
}

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

export class TenantCache {
  private readonly cache = new Map<string, CacheEntry<CachedTenant>>()
  private readonly ttlMs: number

  constructor(ttlMs = 5 * 60 * 1000) {
    this.ttlMs = ttlMs
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      throw new Error('Tenant cache TTL must be a positive number of milliseconds')
    }
  }

  get(slug: string): CachedTenant | null {
    const entry = this.cache.get(slug)
    if (!entry) return null

    if (Date.now() >= entry.expiresAt) {
      this.cache.delete(slug)
      return null
    }

    return entry.data
  }

  set(slug: string, data: CachedTenant): void {
    this.cache.set(slug, {
      data: { id: data.id, slug: data.slug },
      expiresAt: Date.now() + this.ttlMs,
    })
  }

  invalidate(slug: string): void {
    this.cache.delete(slug)
  }

  clear(): void {
    this.cache.clear()
  }
}

export default TenantCache
