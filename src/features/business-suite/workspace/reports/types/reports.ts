export type ReportDomain = 'sales' | 'purchases' | 'inventory' | 'customers' | 'suppliers' | 'accounting' | 'human_resources' | 'operations'
export type ReportFormat = 'screen' | 'csv' | 'xlsx' | 'pdf'
export type ReportScheduleFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly'

export interface ReportDateRange { from: string; to: string }
export interface ReportFilter {
  dateRange?: ReportDateRange
  branchId?: string
  categoryId?: string
  status?: string
  groupBy?: 'day' | 'week' | 'month' | 'quarter'
}
export interface ReportDefinition {
  key: string
  title: string
  description: string
  domain: ReportDomain
  requiredPermission: string
  supportedFormats: ReportFormat[]
}
export interface ReportRequest {
  tenantId: string
  reportKey: string
  filters: ReportFilter
  format: ReportFormat
}
export interface ReportColumn { key: string; label: string; dataType: 'text' | 'number' | 'currency' | 'date' | 'percentage' }
export interface ReportResult {
  reportKey: string
  generatedAt: string
  currencyCode: string | null
  columns: ReportColumn[]
  rows: Array<Record<string, string | number | null>>
}
