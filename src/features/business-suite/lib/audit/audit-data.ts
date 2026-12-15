/** Shared paginated reader for tenant-scoped audit queries.
 * Pass a Supabase query that already includes .eq('tenant_id', tenantId).
 * RLS remains the authorization boundary; this helper only avoids PostgREST's
 * per-response row cap. Queries should include a deterministic order where possible.
 */
export async function readAuditResult<T = any>(
  query: any,
  options: { pageSize?: number; maxRows?: number; label?: string } = {},
): Promise<{ data: T[]; error: { message: string } | null }> {
  const pageSize = Math.max(1, Math.min(options.pageSize ?? 1000, 1000));
  const maxRows = Math.max(pageSize, Math.min(options.maxRows ?? 100000, 250000));
  const rows: T[] = [];
  const orderedQuery = query.order('id', { ascending: true });
  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const end = Math.min(offset + pageSize, maxRows) - 1;
    const { data, error } = await orderedQuery.range(offset, end);
    if (error) throw new Error(`Business Suite audit query failed${options.label ? ` (${options.label})` : ''}: ${error.message}`);
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < end - offset + 1) return { data: rows, error: null };
  }
  if (rows.length >= maxRows) {
    console.warn('[Business Suite Audit] Row safety cap reached; results may be incomplete.', options.label ?? '');
  }
  return { data: rows, error: null };
}
