export interface StorageQuotaUsage {
  dbUsedBytes: number;
  fileUsedBytes: number;
}
export interface StorageQuotaLimits {
  dbLimitBytes: number | null;
  fileLimitBytes: number | null;
}
export interface StorageQuota extends StorageQuotaUsage, StorageQuotaLimits {
  dbPercent: number;
  filePercent: number;
  warningLevel: 'none' | 'warning' | 'critical' | 'blocked';
  canCreateRecords: boolean;
  canUploadFiles: boolean;
  canCompleteSales: boolean;
}
export interface StorageQuotaRepository {
  getUsage(tenantId: string): Promise<StorageQuotaUsage>;
  getLimits(tenantId: string): Promise<StorageQuotaLimits>;
  adjustFileStorage?(tenantId: string, deltaBytes: number): Promise<void>;
}
export type QuotaWriteType = 'standard' | 'essential' | 'file';

const CACHE_TTL_MS = 60_000;
const quotaCache = new Map<string, { data: StorageQuota; expiresAt: number }>();

function warningLevel(dbPercent: number, filePercent: number): StorageQuota['warningLevel'] {
  const max = Math.max(dbPercent, filePercent);
  if (max >= 100) return 'blocked';
  if (max >= 90) return 'critical';
  if (max >= 80) return 'warning';
  return 'none';
}
function percent(used: number, limit: number | null): number {
  return limit && limit > 0 ? (used / limit) * 100 : 0;
}

export async function getStorageQuota(
  tenantId: string,
  repository: StorageQuotaRepository,
  forceRefresh = false,
): Promise<StorageQuota> {
  const cached = quotaCache.get(tenantId);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.data;
  const [usage, limits] = await Promise.all([repository.getUsage(tenantId), repository.getLimits(tenantId)]);
  const dbPercent = percent(usage.dbUsedBytes, limits.dbLimitBytes);
  const filePercent = percent(usage.fileUsedBytes, limits.fileLimitBytes);
  const data: StorageQuota = {
    ...usage, ...limits,
    dbPercent: Math.round(dbPercent * 10) / 10,
    filePercent: Math.round(filePercent * 10) / 10,
    warningLevel: warningLevel(dbPercent, filePercent),
    canCreateRecords: !limits.dbLimitBytes || dbPercent < 100,
    canUploadFiles: !limits.fileLimitBytes || filePercent < 100,
    canCompleteSales: !limits.dbLimitBytes || dbPercent < 110,
  };
  quotaCache.set(tenantId, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
}

export async function checkCanWrite(
  tenantId: string,
  type: QuotaWriteType,
  repository: StorageQuotaRepository,
): Promise<{ allowed: boolean; reason?: string }> {
  const quota = await getStorageQuota(tenantId, repository);
  if (type === 'file' && !quota.canUploadFiles) return { allowed: false, reason: 'File storage limit reached. Upgrade your plan to upload more files.' };
  if (type === 'essential' && !quota.canCompleteSales) return { allowed: false, reason: 'Database storage limit exceeded. Upgrade your plan to continue.' };
  if (type === 'standard' && !quota.canCreateRecords) return { allowed: false, reason: 'Database storage limit reached. Upgrade your plan to create more records.' };
  return { allowed: true };
}

export async function requireQuota(
  tenantId: string,
  type: QuotaWriteType,
  repository: StorageQuotaRepository,
  fileSizeBytes = 0,
): Promise<Response | null> {
  const check = await checkCanWrite(tenantId, type, repository);
  if (!check.allowed) return Response.json({ error: check.reason, code: 'STORAGE_LIMIT', quotaType: type }, { status: 402 });
  if (type === 'file' && fileSizeBytes > 0) {
    const quota = await getStorageQuota(tenantId, repository);
    if (quota.fileLimitBytes !== null && fileSizeBytes > quota.fileLimitBytes - quota.fileUsedBytes) {
      return Response.json({
        error: `File exceeds remaining storage. ${formatBytes(Math.max(0, quota.fileLimitBytes - quota.fileUsedBytes))} remain.`,
        code: 'STORAGE_LIMIT',
        quotaType: type,
      }, { status: 402 });
    }
  }
  return null;
}

export async function adjustFileStorage(
  tenantId: string,
  deltaBytes: number,
  repository: StorageQuotaRepository,
): Promise<void> {
  if (!Number.isFinite(deltaBytes)) throw new Error('Storage adjustment must be a finite number.');
  if (deltaBytes === 0) return;
  if (!repository.adjustFileStorage) throw new Error('Storage quota repository does not support usage adjustments.');
  await repository.adjustFileStorage(tenantId, deltaBytes);
  invalidateStorageCache(tenantId);
}

export function invalidateStorageCache(tenantId: string): void {
  quotaCache.delete(tenantId);
}
export function invalidateAllStorageCache(): void {
  quotaCache.clear();
}
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
