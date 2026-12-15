/**
 * Browser-side import progress store.
 * Replaces the original server globalThis store; it is intentionally ephemeral.
 * Durable job history and large imports belong in a trusted Supabase Edge Function.
 */
export type ImportJobStatus = 'processing' | 'done' | 'error'
export interface ImportJob {
  jobId: string; tenantId: string; userId: string; entityName: string;
  status: ImportJobStatus; total: number; processed: number; imported: number;
  skipped: number; autoCreated: number; errors: {row:number;message:string}[];
  errorMessage?: string; startedAt: number; completedAt?: number;
}
const jobs = new Map<string, ImportJob>()
const TTL = 2 * 60 * 60 * 1000
export function createJob(job: ImportJob): void {
  jobs.set(job.jobId, job)
  const cutoff = Date.now() - TTL
  for (const [id, job] of jobs) if (job.startedAt < cutoff) jobs.delete(id)
}
export function getJob(jobId: string): ImportJob | undefined { return jobs.get(jobId) }
export function updateJob(jobId: string, patch: Partial<ImportJob>): ImportJob | undefined {
  const job = jobs.get(jobId)
  if (!job) return undefined
  const updated = {...job, ...patch}
  jobs.set(jobId, updated)
  return updated
}
export function clearJobs(): void { jobs.clear() }
