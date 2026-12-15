import { supabase } from '../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../shared/types/businessSuite'

const BUCKET = 'business-suite-attachments'
const MAX_FILE_SIZE = 10 * 1024 * 1024

export const ATTACHMENT_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
] as const

export interface BusinessSuiteAttachment {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  filePath: string
  category: string | null
  description: string | null
  createdAt: string
  uploadedByUser: { fullName: string | null } | null
}

interface AttachmentRow {
  id: string
  file_name: string
  file_type: string
  file_size: number
  file_path: string
  entity_type: string
  entity_id: string
  category: string | null
  description: string | null
  created_at: string
  uploaded_by: string | null
}

interface AttachmentHandlerOptions {
  /** Value stored in the attachment entity_type column. */
  entityType: string
  /** Must query the parent record using both tenantId and entityId. */
  validateEntity: (tenantId: string, entityId: string) => Promise<boolean>
  /** Optional integration points for the module's quota and realtime systems. */
  checkQuota?: (tenantId: string, fileSize: number) => Promise<void>
  onChanged?: (tenantId: string, entityId: string) => void | Promise<void>
}

export interface AttachmentUploadResult {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  filePath: string
  createdAt: string
}

function toAttachment(row: AttachmentRow): BusinessSuiteAttachment {
  return {
    id: row.id,
    fileName: row.file_name,
    fileType: row.file_type,
    fileSize: Number(row.file_size),
    filePath: row.file_path,
    category: row.category,
    description: row.description,
    createdAt: row.created_at,
    // The original API joined an application user table. No equivalent public
    // profile relation is established yet, so keep the response field nullable.
    uploadedByUser: null,
  }
}

function safeFileName(name: string): string {
  const cleaned = name.normalize('NFKC').replace(/[^\w.() -]/g, '_').replace(/\s+/g, '_')
  return cleaned.slice(-150) || 'attachment'
}

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

function validateFile(file: File): string | null {
  if (!file.size) return 'Empty files cannot be uploaded'
  if (file.size > MAX_FILE_SIZE) return 'File size must not exceed 10 MB'
  if (!(ATTACHMENT_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return 'This file type is not allowed'
  }
  return null
}

function assertEntityType(entityType: string): void {
  if (!entityType.trim() || entityType.length > 100) {
    throw new Error('A valid attachment entity type is required.')
  }
}

async function assertWorkspace(tenant: BusinessSuiteTenantContext): Promise<void> {
  const { data, error } = await supabase
    .from('grobaltech_tenants')
    .select('id')
    .eq('id', tenant.tenantId)
    .eq('slug', tenant.tenantSlug)
    .eq('feature_key', 'business_suite')
    .eq('status', 'active')
    .maybeSingle()

  if (error || !data) throw new Error('The Business Suite workspace is unavailable or you do not have access.')
}

async function assertSignedIn(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new Error('You must sign in with your Grobaltech account.')
  return data.user.id
}

/**
 * React/Supabase equivalent of the original Next.js attachment route factory.
 * Supabase RLS enforces tenant membership and upload/delete role restrictions.
 */
export function createAttachmentHandler(options: AttachmentHandlerOptions) {
  assertEntityType(options.entityType)

  async function GET(tenant: BusinessSuiteTenantContext, entityId: string): Promise<BusinessSuiteAttachment[]> {
    await assertWorkspace(tenant)
    if (!await options.validateEntity(tenant.tenantId, entityId)) {
      throw new Error('The record this attachment belongs to was not found.')
    }

    const { data, error } = await supabase
      .from('business_suite_attachments')
      .select('id, file_name, file_type, file_size, file_path, entity_type, entity_id, category, description, uploaded_by, created_at')
      .eq('tenant_id', tenant.tenantId)
      .eq('entity_type', options.entityType)
      .eq('entity_id', entityId)
      .order('created_at', { ascending: false })

    if (error) throw new Error('Failed to fetch attachments.')
    return ((data ?? []) as unknown as AttachmentRow[]).map(toAttachment)
  }

  async function POST(
    tenant: BusinessSuiteTenantContext,
    entityId: string,
    file: File,
  ): Promise<AttachmentUploadResult> {
    const userId = await assertSignedIn()
    await assertWorkspace(tenant)
    if (!await options.validateEntity(tenant.tenantId, entityId)) {
      throw new Error('The record this attachment belongs to was not found.')
    }

    const validationError = validateFile(file)
    if (validationError) throw new Error(validationError)
    await options.checkQuota?.(tenant.tenantId, file.size)

    const contentHash = await sha256(file)
    const { data: duplicate, error: duplicateError } = await supabase
      .from('business_suite_attachments')
      .select('id')
      .eq('tenant_id', tenant.tenantId)
      .eq('entity_type', options.entityType)
      .eq('entity_id', entityId)
      .eq('content_hash', contentHash)
      .maybeSingle()

    if (duplicateError) throw new Error('Unable to check for duplicate attachments.')
    if (duplicate) throw new Error('This file has already been uploaded to this record.')

    const { data: reusable, error: reusableError } = await supabase
      .from('business_suite_attachments')
      .select('file_path')
      .eq('tenant_id', tenant.tenantId)
      .eq('content_hash', contentHash)
      .limit(1)
      .maybeSingle()

    if (reusableError) throw new Error('Unable to check existing file storage.')

    let filePath = reusable?.file_path as string | undefined
    let uploadedNewObject = false

    if (!filePath) {
      filePath = `${tenant.tenantId}/${options.entityType}/${entityId}/${contentHash}-${safeFileName(file.name)}`
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: '3600',
        })
      if (uploadError) throw new Error('Failed to store the attachment.')
      uploadedNewObject = true
    }

    const { data: inserted, error: insertError } = await supabase
      .from('business_suite_attachments')
      .insert({
        tenant_id: tenant.tenantId,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        file_type: file.type,
        content_hash: contentHash,
        is_private: true,
        entity_type: options.entityType,
        entity_id: entityId,
        uploaded_by: userId,
      })
      .select('id, file_name, file_type, file_size, file_path, created_at')
      .single()

    if (insertError || !inserted) {
      if (uploadedNewObject) {
        await supabase.storage.from(BUCKET).remove([filePath])
      }
      throw new Error('Failed to save attachment details.')
    }

    await options.onChanged?.(tenant.tenantId, entityId)
    return {
      id: inserted.id,
      fileName: inserted.file_name,
      fileType: inserted.file_type,
      fileSize: Number(inserted.file_size),
      filePath: inserted.file_path,
      createdAt: inserted.created_at,
    }
  }

  async function DELETE(
    tenant: BusinessSuiteTenantContext,
    entityId: string,
    attachmentId: string,
  ): Promise<{ success: true }> {
    await assertSignedIn()
    await assertWorkspace(tenant)

    const { data: attachment, error: lookupError } = await supabase
      .from('business_suite_attachments')
      .select('id, file_path, content_hash')
      .eq('id', attachmentId)
      .eq('tenant_id', tenant.tenantId)
      .eq('entity_type', options.entityType)
      .eq('entity_id', entityId)
      .maybeSingle()

    if (lookupError) throw new Error('Unable to find the attachment.')
    if (!attachment) throw new Error('Attachment not found.')

    const { error: deleteError } = await supabase
      .from('business_suite_attachments')
      .delete()
      .eq('id', attachmentId)
      .eq('tenant_id', tenant.tenantId)

    if (deleteError) throw new Error('Failed to delete attachment details.')

    const { data: remaining, error: remainingError } = await supabase
      .from('business_suite_attachments')
      .select('id')
      .eq('tenant_id', tenant.tenantId)
      .eq('content_hash', attachment.content_hash)
      .limit(1)

    if (remainingError) {
      // Keep the object if reference status cannot be established.
      throw new Error('Attachment was unlinked, but storage cleanup could not be checked.')
    }

    if (!remaining?.length) {
      const { error: storageError } = await supabase.storage.from(BUCKET).remove([attachment.file_path])
      if (storageError) throw new Error('Attachment was unlinked, but its stored file could not be removed.')
    }

    await options.onChanged?.(tenant.tenantId, entityId)
    return { success: true }
  }

  return { GET, POST, DELETE }
}

export async function createAttachmentSignedUrl(
  tenant: BusinessSuiteTenantContext,
  filePath: string,
  expiresInSeconds = 300,
): Promise<string> {
  await assertWorkspace(tenant)
  if (!filePath.startsWith(`${tenant.tenantId}/`)) {
    throw new Error('Attachment path does not belong to this workspace.')
  }
  const ttl = Math.min(Math.max(Math.trunc(expiresInSeconds), 30), 3600)
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, ttl)
  if (error || !data?.signedUrl) throw new Error('Unable to create an attachment download link.')
  return data.signedUrl
}
