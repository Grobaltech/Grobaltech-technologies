import { uploadStoredObject } from './supabase-storage'

const THUMB_MAX_WIDTH = 400
const THUMB_MAX_HEIGHT = 400
const THUMB_QUALITY = 0.8

export interface ThumbnailResult {
  thumbnailUrl: string
  imageWidth: number
  imageHeight: number
}

/** Browser-native JPEG thumbnail generation; animated and unsupported images are skipped. */
export async function generateThumbnail(
  file: Blob,
  fileType: string,
  storageKeyBase: string,
  isPrivate: boolean,
  tenantId: string,
): Promise<ThumbnailResult | null> {
  void isPrivate;
  if (!fileType.startsWith('image/') || fileType === 'image/svg+xml' || fileType === 'image/gif') return null
  if (!tenantId || !storageKeyBase.startsWith(`${tenantId}/`)) return null
  if (typeof createImageBitmap === 'undefined') return null

  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, THUMB_MAX_WIDTH / bitmap.width, THUMB_MAX_HEIGHT / bitmap.height)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(width, height)
      : Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      return null
    }
    context.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()

    let thumbnail: Blob
    if ('convertToBlob' in canvas) {
      thumbnail = await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/jpeg', quality: THUMB_QUALITY })
    } else {
      thumbnail = await new Promise<Blob>((resolve, reject) => {
        (canvas as HTMLCanvasElement).toBlob(blob => blob ? resolve(blob) : reject(new Error('Thumbnail encoding failed')), 'image/jpeg', THUMB_QUALITY)
      })
    }
    const base = storageKeyBase.replace(/\.[^.]+$/, '')
    const path = `${tenantId}/thumbnails/${base.split('/').slice(2).join('/')}_thumb.jpg`
    const thumbnailUrl = await uploadStoredObject(path, thumbnail, 'image/jpeg')
    return { thumbnailUrl, imageWidth: bitmap.width, imageHeight: bitmap.height }
  } catch {
    return null
  }
}
