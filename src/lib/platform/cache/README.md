# Platform cache

Shared cache utilities used by platform-level tenant resolution.

## Source conversion

| Original Smart ERP file | Grobaltech destination | Status |
| --- | --- | --- |
| `src/lib/cache/tenant-cache.ts` | `src/lib/platform/cache/tenant-cache.ts` | Converted |

## TenantCache

- Preserves the original slug-keyed `get`, `set`, `invalidate`, and `clear` API.
- Uses a five-minute default TTL; callers may supply a different positive TTL.
- Stores only the tenant ID and slug.
- Removes expired entries on read.
- Is process/edge-isolate local, not a distributed cache. Supabase remains the source of truth; a cache miss must fall through to authoritative tenant resolution.

No database migration is required.
