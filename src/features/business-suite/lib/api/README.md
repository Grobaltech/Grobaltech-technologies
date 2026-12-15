# Business Suite API utilities

## Attachment handler

`createAttachmentHandler(options)` is the React/Supabase conversion of the original Smart ERP `src/lib/api/attachment-handler.ts`.

- `GET(tenant, entityId)`: lists the record's attachments, newest first.
- `POST(tenant, entityId, file)`: validates the original MIME allowlist and 10 MB limit, hashes the content with SHA-256, rejects duplicates on the same record, and reuses an existing object within the same tenant.
- `DELETE(tenant, entityId, attachmentId)`: removes the attachment reference and deletes the stored object only when no other attachment references that content hash.
- `createAttachmentSignedUrl(...)`: creates a short-lived download URL for a tenant-owned private object.

The factory requires a module-specific `validateEntity(tenantId, entityId)` callback. That callback must verify the parent record using both identifiers; the generic attachment layer does not assume a particular module's table or primary key.

Optional `checkQuota` and `onChanged` callbacks preserve integration points for the source's storage-quota and websocket/cache invalidation behavior without inventing replacements. The storage-quota and realtime adapters are not yet ported.

Supabase RLS is the security boundary. Members can read tenant attachment metadata and objects; owners, admins, managers, supervisors, and inventory managers can upload/delete. The bucket is private and has a 10 MB limit. The migration depends on the existing `private.has_business_suite_access(uuid, text[])` helper from the Business Suite POS foundation migration.

**Migration status:** committed for review only; it has not been applied. No build or tests were run.
