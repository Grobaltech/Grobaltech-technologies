import {
  uploadStoredObject,
  deleteStoredObject,
  storedObjectExists,
  keyFromUrl,
  listStoredObjects,
  deleteManyStoredObjects,
  createStoredObjectSignedUrl,
} from './supabase-storage'

const ALLOWED_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt',
  'ppt', 'pptx', 'mp4', 'mov', 'avi', 'webm', 'ogg',
  'zip', 'rar', '7z',
])
const MAX_FILE_SIZE = 100 * 1024 * 1024

export interface ValidateOptions {
  allowedTypes?: string[]
  maxSize?: number
}
export interface StoreOptions {
  tenantId: string
  tenantSlug?: string
  isPrivate?: boolean
}
export interface StoreResult {
  fileUrl: string
  contentHash: string
  fileSize: number
}

const extensionMimeMap: Record<string, string[]> = {
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'], gif: ['image/gif'], webp: ['image/webp'],
  pdf: ['application/pdf'], doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  csv: ['text/csv', 'text/plain', 'application/csv'], txt: ['text/plain'],
  mp4: ['video/mp4'], mov: ['video/quicktime'], avi: ['video/x-msvideo'],
  webm: ['video/webm'], ogg: ['video/ogg', 'audio/ogg'],
  zip: ['application/zip', 'application/x-zip-compressed'],
  rar: ['application/x-rar-compressed', 'application/vnd.rar'],
  '7z': ['application/x-7z-compressed'],
}

const extensionContentTypes: Record<string, string> = Object.fromEntries(
  Object.entries(extensionMimeMap).map(([ext, values]) => [ext, values[0]]),
)

export async function computeFileHash(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function validateFile(
  file: { name: string; type: string; size: number },
  options: ValidateOptions = {},
): { valid: boolean; error?: string } {
  const maxSize = options.maxSize ?? MAX_FILE_SIZE
  if (!file.size) return { valid: false, error: 'Empty files cannot be uploaded' }
  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB` }
  }
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, error: `File type .${ext || 'unknown'} is not allowed` }
  }
  if (options.allowedTypes && !options.allowedTypes.includes(file.type)) {
    return { valid: false, error: `File type ${file.type} is not allowed` }
  }
  const allowedMimes = extensionMimeMap[ext]
  if (file.type && allowedMimes && !allowedMimes.includes(file.type) && file.type !== 'application/octet-stream') {
    return { valid: false, error: `File extension .${ext} does not match content type ${file.type}` }
  }
  if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
    return { valid: false, error: 'Invalid file name' }
  }
  return { valid: true }
}

function safeFileName(name: string): string {
  return name.normalize('NFKC').replace(/[^\w.() -]/g, '_').replace(/\s+/g, '_').slice(-150) || 'file'
}

export async function storeFile(
  file: File | Blob,
  originalName: string,
  options: StoreOptions,
): Promise<StoreResult> {
  if (!options.tenantId) throw new Error('A tenant ID is required for tenant-scoped file storage.')
  const validation = validateFile({ name: originalName, type: file.type, size: file.size })
  if (!validation.valid) throw new Error(validation.error)
  const contentHash = await computeFileHash(file)
  const ext = originalName.split('.').pop()?.toLowerCase() || 'bin'
  const prefix = contentHash.slice(0, 2)
  const fileName = `${contentHash.slice(0, 12)}-${Date.now()}-${safeFileName(originalName)}`
  const path = `${options.tenantId}/files/${prefix}/${fileName}`
  const contentType = file.type || extensionContentTypes[ext] || 'application/octet-stream'
  const fileUrl = await uploadStoredObject(path, file, contentType)
  return { fileUrl, contentHash, fileSize: file.size }
}

export async function deleteStoredFile(
  fileUrl: string,
  tenantId: string,
  thumbnailUrl?: string | null,
): Promise<boolean> {
  const key = keyFromUrl(fileUrl)
  if (!key || !key.startsWith(`${tenantId}/`)) return false
  const result = await deleteStoredObject(key)
  if (thumbnailUrl) {
    const thumbKey = keyFromUrl(thumbnailUrl)
    if (thumbKey?.startsWith(`${tenantId}/`)) await deleteStoredObject(thumbKey)
  }
  return result
}

export async function fileExists(fileUrl: string, tenantId: string): Promise<boolean> {
  const key = keyFromUrl(fileUrl)
  if (!key || !key.startsWith(`${tenantId}/`)) return false
  return storedObjectExists(key)
}

export async function deleteTenantFiles(_tenantId: string): Promise<number> {
  throw new Error('Tenant-wide file deletion is disabled in the browser. Grobaltech tenant closure retains data; any approved retention purge must run through a trusted platform service.')
}

export async function deleteFilesByUrls(urls: string[], tenantId: string): Promise<number> {
  const keys = urls.map(keyFromUrl).filter((key): key is string => Boolean(key?.startsWith(`${tenantId}/`)))
  return deleteManyStoredObjects(keys)
}

export async function getStoredFileUrl(fileUrl: string, tenantId: string, expiresInSeconds = 300): Promise<string> {
  const key = keyFromUrl(fileUrl)
  if (!key || !key.startsWith(`${tenantId}/`)) throw new Error('File does not belong to this tenant.')
  return createStoredObjectSignedUrl(key, expiresInSeconds)
}
