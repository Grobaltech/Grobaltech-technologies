import { supabase } from '../../../../lib/supabase'

export const BUSINESS_SUITE_FILE_BUCKET = 'business-suite-files'

export interface StoredObject {
  path: string
  contentType: string
  size: number
}

function normalizeKey(key: string): string {
  return key.replace(/^\/+/, '').replace(/\\/g, '/')
}

export async function uploadStoredObject(
  key: string,
  body: Blob | File | ArrayBuffer | Uint8Array,
  contentType = 'application/octet-stream',
): Promise<string> {
  const path = normalizeKey(key)
  const { error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).upload(path, body, {
    contentType,
    upsert: false,
    cacheControl: '3600',
  })
  if (error) throw new Error(`File upload failed: ${error.message}`)
  return path
}

export async function deleteStoredObject(key: string): Promise<boolean> {
  const path = normalizeKey(key)
  const { error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).remove([path])
  return !error
}

export async function getStoredObject(key: string): Promise<{ blob: Blob; contentType: string } | null> {
  const { data, error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).download(normalizeKey(key))
  if (error || !data) return null
  return { blob: data, contentType: data.type || 'application/octet-stream' }
}

export async function storedObjectExists(key: string): Promise<boolean> {
  const path = normalizeKey(key)
  const lastSlash = path.lastIndexOf('/')
  const folder = lastSlash >= 0 ? path.slice(0, lastSlash) : ''
  const name = lastSlash >= 0 ? path.slice(lastSlash + 1) : path
  const { data, error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).list(folder, {
    search: name,
    limit: 100,
  })
  return !error && Boolean(data?.some(item => item.name === name))
}

export async function listStoredObjects(prefix: string): Promise<string[]> {
  const normalized = normalizeKey(prefix).replace(/\/$/, '')
  const paths: string[] = []
  async function walk(folder: string): Promise<void> {
    let offset = 0
    while (true) {
      const { data, error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).list(folder, {
        limit: 100,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      })
      if (error) throw new Error(`Unable to list stored files: ${error.message}`)
      if (!data?.length) break
      for (const item of data) {
        const path = folder ? `${folder}/${item.name}` : item.name
        if (item.id === null) await walk(path)
        else paths.push(path)
      }
      if (data.length < 100) break
      offset += data.length
    }
  }
  await walk(normalized)
  return paths
}

export async function deleteManyStoredObjects(paths: string[]): Promise<number> {
  let removed = 0
  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100)
    const { error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).remove(batch)
    if (!error) removed += batch.length
  }
  return removed
}

export async function createStoredObjectSignedUrl(key: string, expiresIn = 300): Promise<string> {
  const ttl = Math.min(Math.max(Math.trunc(expiresIn), 30), 3600)
  const { data, error } = await supabase.storage.from(BUSINESS_SUITE_FILE_BUCKET).createSignedUrl(normalizeKey(key), ttl)
  if (error || !data?.signedUrl) throw new Error('Unable to create a secure file link.')
  return data.signedUrl
}

/** Legacy key resolver retained for old stored file references. */
export function keyFromUrl(url: string): string | null {
  if (!url) return null
  if (url.startsWith('/storage/private/')) return url.slice('/storage/private/'.length)
  if (url.startsWith('/uploads/')) return url.slice('/uploads/'.length)
  try {
    const parsed = new URL(url)
    if (parsed.pathname) return parsed.pathname.replace(/^\//, '')
  } catch {
    return null
  }
  return null
}
