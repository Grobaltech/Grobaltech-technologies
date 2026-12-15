# Business Suite files

Converted from the original Smart ERP `src/lib/files/` folder (five source files).

| Original | React/Supabase destination |
|---|---|
| `audit.ts` | `audit.ts` |
| `index.ts` | `index.ts` |
| `r2.ts` | `supabase-storage.ts` |
| `storage.ts` | `storage.ts` |
| `thumbnail.ts` | `thumbnail.ts` |

## Architecture changes

- Replaced the server-side AWS S3/R2 SDK and secret environment variables with authenticated Supabase Storage operations.
- All objects are private and stored under the tenant UUID. Downloads use short-lived signed URLs.
- Upload/delete/list operations are tenant-scoped and enforced by Storage RLS.
- File hashes use browser Web Crypto; upload inputs are browser `File`/`Blob`, not Node `Buffer`.
- Thumbnails use browser-native image decoding/canvas instead of the Node-only `sharp` package.
- Request metadata accepts the standard Web `Request` API, not Next.js `NextRequest`.
- Tenant-wide deletion is deliberately disabled in the browser. Grobaltech tenant closure retains data; any approved retention purge must run through a trusted platform service. Individual file deletion remains tenant-scoped.

## Migration

`20261215160000_business_suite_files.sql` creates the private `business-suite-files` bucket, tenant-scoped object policies, and `business_suite_file_audit_logs`.

The migration has not been applied. Existing attachments continue using their separate `business-suite-attachments` bucket and handler. This module is for the original general file workflows, not a replacement for that attachment handler.

## Compatibility notes

- `computeFileHash` is asynchronous because Web Crypto is asynchronous.
- `storeFile` now requires `tenantId`; `tenantSlug` is retained as an optional descriptive field but is not used as a security boundary.
- Stored `fileUrl` values are private object paths, not public CDN URLs. Use `getStoredFileUrl` to obtain a time-limited download URL.
- The old R2 CDN URL parser remains tolerant of legacy URL paths, but old R2 objects must be migrated before they can be served from the new Supabase bucket.
