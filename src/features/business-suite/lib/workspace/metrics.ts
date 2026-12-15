/**
 * Tenant-scoped workspace metric, chart and quick-list registry.
 *
 * The original file embedded Drizzle queries against the legacy schema.
 * This React/Supabase port preserves every supported key and result shape,
 * while delegating data access to a repository implemented against the
 * current Business Suite Supabase schema.
 */
import type { ChartData, QuickListData } from './types';

export const WORKSPACE_METRIC_KEYS = [
  'today_appointments','draft_work_orders','pending_work_orders','pending_estimates',
  'low_stock_items','total_items','total_customers','today_sales_count',
  'today_sales_total','month_sales_total','total_suppliers','pending_purchase_orders',
  'total_vehicles','total_warehouses',
] as const;
export type WorkspaceMetricKey = typeof WORKSPACE_METRIC_KEYS[number];

export const WORKSPACE_CHART_KEYS = [
  'sales_last_7_days','sales_by_payment_method','work_orders_by_status',
  'top_selling_items','monthly_revenue','purchase_orders_by_status','stock_value_by_warehouse',
] as const;
export type WorkspaceChartKey = typeof WORKSPACE_CHART_KEYS[number];

export const WORKSPACE_QUICK_LIST_KEYS = [
  'recent_sales','recent_work_orders','recent_customers','recent_purchase_orders',
  'recent_estimates','recent_appointments','low_stock_items',
] as const;
export type WorkspaceQuickListKey = typeof WORKSPACE_QUICK_LIST_KEYS[number];

export interface WorkspaceMetricsRepository {
  /** Must enforce membership and tenant_id scope for every query. */
  fetchMetric(tenantId: string, key: WorkspaceMetricKey): Promise<number>;
  fetchChart(tenantId: string, key: WorkspaceChartKey): Promise<ChartData>;
  fetchQuickList(tenantId: string, key: WorkspaceQuickListKey, limit: number): Promise<QuickListData>;
}

export function getMetricKeys(): string[] { return [...WORKSPACE_METRIC_KEYS]; }
export function getChartKeys(): string[] { return [...WORKSPACE_CHART_KEYS]; }
export function getQuickListKeys(): string[] { return [...WORKSPACE_QUICK_LIST_KEYS]; }

function isOneOf<T extends readonly string[]>(values:T, value:string): value is T[number] {
  return (values as readonly string[]).includes(value);
}

export async function fetchMetric(repository:WorkspaceMetricsRepository,tenantId:string,key:string):Promise<number|null>{
  if(!tenantId||!isOneOf(WORKSPACE_METRIC_KEYS,key))return null;
  return repository.fetchMetric(tenantId,key);
}
export async function fetchMetrics(repository:WorkspaceMetricsRepository,tenantId:string,keys:string[]):Promise<Record<string,{value:number}>>{
  const results:Record<string,{value:number}>={};
  await Promise.all(keys.map(async key=>{
    const value=await fetchMetric(repository,tenantId,key);
    if(value!==null)results[key]={value};
  }));
  return results;
}
export async function fetchChartData(repository:WorkspaceMetricsRepository,tenantId:string,key:string):Promise<ChartData|null>{
  if(!tenantId||!isOneOf(WORKSPACE_CHART_KEYS,key))return null;
  return repository.fetchChart(tenantId,key);
}
export async function fetchQuickListData(repository:WorkspaceMetricsRepository,tenantId:string,key:string,limit=5):Promise<QuickListData|null>{
  if(!tenantId||!isOneOf(WORKSPACE_QUICK_LIST_KEYS,key))return null;
  const safeLimit=Number.isFinite(limit)?Math.min(100,Math.max(1,Math.trunc(limit))):5;
  return repository.fetchQuickList(tenantId,key,safeLimit);
}
