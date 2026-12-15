import type { ReportDefinition, ReportDomain } from '../types/reports'

export const reportDomainLabels: Record<ReportDomain, string> = {
  sales: 'Sales', purchases: 'Purchases', inventory: 'Inventory', customers: 'Customers',
  suppliers: 'Suppliers', accounting: 'Accounting', human_resources: 'Human Resources', operations: 'Operations',
}

export const businessSuiteReports: ReportDefinition[] = [
  { key: 'sales-summary', title: 'Sales summary', description: 'Sales totals and trends by period, branch and category.', domain: 'sales', requiredPermission: 'reports.sales.read', supportedFormats: ['screen', 'csv', 'xlsx', 'pdf'] },
  { key: 'sales-by-item', title: 'Sales by item', description: 'Item quantities, net sales, discounts and returns.', domain: 'sales', requiredPermission: 'reports.sales.read', supportedFormats: ['screen', 'csv', 'xlsx'] },
  { key: 'purchase-summary', title: 'Purchase summary', description: 'Purchase orders, goods received and supplier invoices.', domain: 'purchases', requiredPermission: 'reports.purchases.read', supportedFormats: ['screen', 'csv', 'xlsx', 'pdf'] },
  { key: 'stock-on-hand', title: 'Stock on hand', description: 'Available stock by item, category and branch.', domain: 'inventory', requiredPermission: 'reports.inventory.read', supportedFormats: ['screen', 'csv', 'xlsx'] },
  { key: 'stock-movements', title: 'Stock movement history', description: 'Receipts, sales, transfers, adjustments and write-offs.', domain: 'inventory', requiredPermission: 'reports.inventory.read', supportedFormats: ['screen', 'csv', 'xlsx'] },
  { key: 'customer-balances', title: 'Customer balances', description: 'Customer receivables and account activity.', domain: 'customers', requiredPermission: 'reports.customers.read', supportedFormats: ['screen', 'csv', 'xlsx', 'pdf'] },
  { key: 'supplier-balances', title: 'Supplier balances', description: 'Supplier payables and settlement activity.', domain: 'suppliers', requiredPermission: 'reports.suppliers.read', supportedFormats: ['screen', 'csv', 'xlsx', 'pdf'] },
  { key: 'profit-loss', title: 'Profit & loss', description: 'Income and expenses from posted ledger entries.', domain: 'accounting', requiredPermission: 'reports.financial.read', supportedFormats: ['screen', 'pdf', 'xlsx'] },
  { key: 'balance-sheet', title: 'Balance sheet', description: 'Assets, liabilities and equity at a reporting date.', domain: 'accounting', requiredPermission: 'reports.financial.read', supportedFormats: ['screen', 'pdf', 'xlsx'] },
  { key: 'trial-balance', title: 'Trial balance', description: 'Debit and credit balances for ledger accounts.', domain: 'accounting', requiredPermission: 'reports.financial.read', supportedFormats: ['screen', 'csv', 'xlsx'] },
  { key: 'attendance-summary', title: 'Attendance summary', description: 'Attendance, lateness and absence trends.', domain: 'human_resources', requiredPermission: 'reports.hr.read', supportedFormats: ['screen', 'csv', 'xlsx'] },
  { key: 'payroll-summary', title: 'Payroll summary', description: 'Approved payroll totals and deductions.', domain: 'human_resources', requiredPermission: 'reports.payroll.read', supportedFormats: ['screen', 'xlsx', 'pdf'] },
  { key: 'branch-performance', title: 'Branch performance', description: 'Compare authorised branch operational indicators.', domain: 'operations', requiredPermission: 'reports.operations.read', supportedFormats: ['screen', 'csv', 'xlsx', 'pdf'] },
]
