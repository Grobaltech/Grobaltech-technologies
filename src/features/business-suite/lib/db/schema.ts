/**
 * Supabase-native Business Suite schema registry.
 *
 * This inventory records the 210 Drizzle tables in the original Smart ERP
 * source. It is not a claim that every source table has been migrated.
 * Grobaltech-owned account, tenant, auth and subscription tables remain in
 * the platform schema. All remaining source business-domain tables map below.
 */
export const BUSINESS_SUITE_TABLES = {
  memberships: 'business_suite_members',
  branches: 'business_suite_branches',
  registers: 'business_suite_registers',
  productCategories: 'business_suite_product_categories',
  products: 'business_suite_products',
  warehouses: 'business_suite_warehouses',
  categories: 'business_suite_categories',
  suppliers: 'business_suite_suppliers',
  items: 'business_suite_items',
  customers: 'business_suite_customers',
  userWarehouses: 'business_suite_user_warehouses',
  warehouseStock: 'business_suite_warehouse_stock',
  stockMovements: 'business_suite_stock_movements',
  stockTransfers: 'business_suite_stock_transfers',
  stockTransferItems: 'business_suite_stock_transfer_items',
  customerCreditTransactions: 'business_suite_customer_credit_transactions',
  cashierShifts: 'business_suite_cashier_shifts',
  sales: 'business_suite_sales',
  saleItems: 'business_suite_sale_items',
  salePayments: 'business_suite_sale_payments',
  fiscalYears: 'business_suite_fiscal_years',
  chartOfAccounts: 'business_suite_chart_of_accounts',
  accountingSettings: 'business_suite_accounting_settings',
  modesOfPayment: 'business_suite_modes_of_payment',
  generalLedgerEntries: 'business_suite_gl_entries',
  purchases: 'business_suite_purchases',
  paymentSchedules: 'business_suite_payment_schedules',
  paymentEntries: 'business_suite_payment_entries',
  paymentEntryAllocations: 'business_suite_payment_entry_allocations',
  paymentLedger: 'business_suite_payment_ledger',
  adminAuditLogs: 'business_suite_admin_audit_logs',
  adminRateLimits: 'business_suite_admin_rate_limits',
  adminSessions: 'business_suite_admin_sessions',
  aiAlerts: 'business_suite_ai_alerts',
  aiErrorLogs: 'business_suite_ai_error_logs',
  attachments: 'business_suite_attachments',
  fileAuditLogs: 'business_suite_file_audit_logs',
  itemSerialNumbers: 'business_suite_item_serial_numbers',
  serialNumberMovements: 'business_suite_serial_number_movements',
  notificationTemplates: 'business_suite_notification_templates',
  smsSettings: 'business_suite_sms_settings',
  notificationLogs: 'business_suite_notification_logs',
  notificationUsage: 'business_suite_notification_usage',
  payHerePayments: 'business_suite_payhere_payments',

  conversations: 'business_suite_conversations',
  messages: 'business_suite_messages',
  staffChatConversations: 'business_suite_staff_chat_conversations',
  staffChatParticipants: 'business_suite_staff_chat_participants',
  staffChatMessages: 'business_suite_staff_chat_messages',
  storageAlerts: 'business_suite_storage_alerts',
  systemSettings: 'business_suite_system_settings',
  couponCodes: 'business_suite_coupon_codes',
  posProfiles: 'business_suite_pos_profiles',
  posProfilePaymentMethods: 'business_suite_pos_profile_payment_methods',
  posProfileUsers: 'business_suite_pos_profile_users',
  posProfileItemGroups: 'business_suite_pos_profile_item_groups',
  posOpeningEntries: 'business_suite_pos_opening_entries',
  posOpeningBalances: 'business_suite_pos_opening_balances',
  posClosingEntries: 'business_suite_pos_closing_entries',
  posClosingReconciliation: 'business_suite_pos_closing_reconciliation',
  loyaltyPrograms: 'business_suite_loyalty_programs',
  vehicleMakes: 'business_suite_vehicle_makes',
  vehicleModels: 'business_suite_vehicle_models',
  vehicleTypes: 'business_suite_vehicle_types',
  vehicleTypeDiagramViews: 'business_suite_vehicle_type_diagram_views',
  vehicles: 'business_suite_vehicles',
  vehicleOwnershipHistory: 'business_suite_vehicle_ownership_history',
  vehicleInventory: 'business_suite_vehicle_inventory',
  testDrives: 'business_suite_test_drives',
  tradeInVehicles: 'business_suite_trade_in_vehicles',
  financingOptions: 'business_suite_financing_options',
  vehicleSaleDetails: 'business_suite_vehicle_sale_details',
  vehicleWarranties: 'business_suite_vehicle_warranties',
  dealers: 'business_suite_dealers',
  vehicleImports: 'business_suite_vehicle_imports',
  dealerAllocations: 'business_suite_dealer_allocations',
  vehicleExpenses: 'business_suite_vehicle_expenses',
  dealershipInspections: 'business_suite_dealership_inspections',
  dealerPayments: 'business_suite_dealer_payments',
  vehicleDocuments: 'business_suite_vehicle_documents',
  partCompatibility: 'business_suite_part_compatibility',
  serviceTypeGroups: 'business_suite_service_type_groups',
  serviceTypes: 'business_suite_service_types',
  laborGuides: 'business_suite_labor_guides',
  workOrders: 'business_suite_work_orders',
  workOrderServices: 'business_suite_work_order_services',
  workOrderParts: 'business_suite_work_order_parts',
  workOrderAssignmentHistory: 'business_suite_work_order_assignment_history',
  coreReturns: 'business_suite_core_returns',
  inspectionTemplates: 'business_suite_inspection_templates',
  inspectionCategories: 'business_suite_inspection_categories',
  inspectionChecklistItems: 'business_suite_inspection_checklist_items',
  vehicleInspections: 'business_suite_vehicle_inspections',
  inspectionResponses: 'business_suite_inspection_responses',
  inspectionDamageMarks: 'business_suite_inspection_damage_marks',
  inspectionPhotos: 'business_suite_inspection_photos',
  appointments: 'business_suite_appointments',
  insuranceCompanies: 'business_suite_insurance_companies',
  insuranceAssessors: 'business_suite_insurance_assessors',
  insuranceEstimates: 'business_suite_insurance_estimates',
  insuranceEstimateItems: 'business_suite_insurance_estimate_items',
  insuranceEstimateRevisions: 'business_suite_insurance_estimate_revisions',
  activityLogs: 'business_suite_activity_logs',
  documentComments: 'business_suite_document_comments',
  estimateTemplates: 'business_suite_estimate_templates',
  insuranceEstimateAttachments: 'business_suite_insurance_estimate_attachments',
  payments: 'business_suite_payments',
  refunds: 'business_suite_refunds',
  heldSales: 'business_suite_held_sales',
  tableGroups: 'business_suite_table_groups',
  tableGroupMembers: 'business_suite_table_group_members',
  restaurantTables: 'business_suite_restaurant_tables',
  modifierGroups: 'business_suite_modifier_groups',
  modifiers: 'business_suite_modifiers',
  modifierGroupItems: 'business_suite_modifier_group_items',
  restaurantOrders: 'business_suite_restaurant_orders',
  restaurantOrderItems: 'business_suite_restaurant_order_items',
  kitchenOrders: 'business_suite_kitchen_orders',
  kitchenOrderItems: 'business_suite_kitchen_order_items',
  recipes: 'business_suite_recipes',
  recipeIngredients: 'business_suite_recipe_ingredients',
  wasteLog: 'business_suite_waste_log',
  reservations: 'business_suite_reservations',
  layaways: 'business_suite_layaways',
  layawayItems: 'business_suite_layaway_items',
  layawayPayments: 'business_suite_layaway_payments',
  giftCards: 'business_suite_gift_cards',
  giftCardTransactions: 'business_suite_gift_card_transactions',
  loyaltyTiers: 'business_suite_loyalty_tiers',
  loyaltyTransactions: 'business_suite_loyalty_transactions',
  commissionRates: 'business_suite_commission_rates',
  commissions: 'business_suite_commissions',
  commissionPayouts: 'business_suite_commission_payouts',
  employeeProfiles: 'business_suite_employee_profiles',
  salaryComponents: 'business_suite_salary_components',
  salaryStructures: 'business_suite_salary_structures',
  salaryStructureComponents: 'business_suite_salary_structure_components',
  salarySlips: 'business_suite_salary_slips',
  salarySlipComponents: 'business_suite_salary_slip_components',
  payrollRuns: 'business_suite_payroll_runs',
  employeeAdvances: 'business_suite_employee_advances',
  advanceRecoveryRecords: 'business_suite_advance_recovery_records',
  moduleAccess: 'business_suite_module_access',
  customRoles: 'business_suite_custom_roles',
  rolePermissionOverrides: 'business_suite_role_permission_overrides',
  dayEndSessions: 'business_suite_day_end_sessions',
  purchaseItems: 'business_suite_purchase_items',
  purchaseOrders: 'business_suite_purchase_orders',
  purchaseOrderItems: 'business_suite_purchase_order_items',
  purchasePayments: 'business_suite_purchase_payments',
  supplierBalanceAudit: 'business_suite_supplier_balance_audit',
  itemSupplierCosts: 'business_suite_item_supplier_costs',
  itemCostHistory: 'business_suite_item_cost_history',
  purchaseReceipts: 'business_suite_purchase_receipts',
  purchaseReceiptItems: 'business_suite_purchase_receipt_items',
  stockTakes: 'business_suite_stock_takes',
  stockTakeItems: 'business_suite_stock_take_items',
  itemBatches: 'business_suite_item_batches',
  purchaseRequisitions: 'business_suite_purchase_requisitions',
  purchaseRequisitionItems: 'business_suite_purchase_requisition_items',
  supplierQuotations: 'business_suite_supplier_quotations',
  supplierQuotationItems: 'business_suite_supplier_quotation_items',
  settings: 'business_suite_settings',
  files: 'business_suite_files',
  fileVersions: 'business_suite_file_versions',
  collections: 'business_suite_collections',
  collectionFiles: 'business_suite_collection_files',
  emailSettings: 'business_suite_email_settings',
  workspaceConfigs: 'business_suite_workspace_configs',
  salesOrders: 'business_suite_sales_orders',
  salesOrderItems: 'business_suite_sales_order_items',
  payhereTransactions: 'business_suite_payhere_transactions',
  exchangeRateCache: 'business_suite_exchange_rate_cache',
  glEntries: 'business_suite_gl_entries',
  journalEntries: 'business_suite_journal_entries',
  journalEntryItems: 'business_suite_journal_entry_items',
  recurringJournalTemplates: 'business_suite_recurring_journal_templates',
  paymentAllocations: 'business_suite_payment_allocations',
  costCenters: 'business_suite_cost_centers',
  bankAccounts: 'business_suite_bank_accounts',
  bankTransactions: 'business_suite_bank_transactions',
  budgets: 'business_suite_budgets',
  budgetItems: 'business_suite_budget_items',
  taxTemplates: 'business_suite_tax_templates',
  taxTemplateItems: 'business_suite_tax_template_items',
  periodClosingVouchers: 'business_suite_period_closing_vouchers',
  paymentTerms: 'business_suite_payment_terms',
  paymentTermsTemplates: 'business_suite_payment_terms_templates',
  paymentTermsTemplateItems: 'business_suite_payment_terms_template_items',
  paymentEntryReferences: 'business_suite_payment_entry_references',
  paymentEntryDeductions: 'business_suite_payment_entry_deductions',
  paymentRequests: 'business_suite_payment_requests',
  dunningTypes: 'business_suite_dunning_types',
  dunnings: 'business_suite_dunnings',
  cancellationReasons: 'business_suite_cancellation_reasons',
  aiChatMessages: 'business_suite_ai_chat_messages',
  letterHeads: 'business_suite_letter_heads',
  printTemplates: 'business_suite_print_templates',
  labelTemplates: 'business_suite_label_templates',
  savedReports: 'business_suite_saved_reports',
  setupProgress: 'business_suite_setup_progress',
} as const;

export type BusinessSuiteTableName = typeof BUSINESS_SUITE_TABLES[keyof typeof BUSINESS_SUITE_TABLES];

export const BUSINESS_SUITE_FOUNDATION_TABLES = Object.freeze(
  Object.values(BUSINESS_SUITE_TABLES),
);

export interface SourceSchemaTableInventoryEntry {
  symbol: string;
  sourceTable: string;
  columnCount: number;
  tenantScoped: boolean;
}

/** Exact table inventory extracted from the original Smart ERP schema.ts. */
export const SOURCE_SCHEMA_TABLE_INVENTORY: readonly SourceSchemaTableInventoryEntry[] = [
  {
    "symbol": "accounts",
    "sourceTable": "accounts",
    "columnCount": 29,
    "tenantScoped": false
  },
  {
    "symbol": "accountSessions",
    "sourceTable": "account_sessions",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "pricingTiers",
    "sourceTable": "pricing_tiers",
    "columnCount": 14,
    "tenantScoped": false
  },
  {
    "symbol": "tenants",
    "sourceTable": "tenants",
    "columnCount": 27,
    "tenantScoped": false
  },
  {
    "symbol": "subscriptionPlans",
    "sourceTable": "subscription_plans",
    "columnCount": 8,
    "tenantScoped": false
  },
  {
    "symbol": "subscriptionPayments",
    "sourceTable": "subscription_payments",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "accountTenants",
    "sourceTable": "account_tenants",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "staffInvites",
    "sourceTable": "staff_invites",
    "columnCount": 8,
    "tenantScoped": false
  },
  {
    "symbol": "subscriptions",
    "sourceTable": "subscriptions",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "accountSubscriptionCredits",
    "sourceTable": "account_subscription_credits",
    "columnCount": 10,
    "tenantScoped": false
  },
  {
    "symbol": "tenantUsage",
    "sourceTable": "tenant_usage",
    "columnCount": 22,
    "tenantScoped": true
  },
  {
    "symbol": "billingInvoices",
    "sourceTable": "billing_invoices",
    "columnCount": 11,
    "tenantScoped": false
  },
  {
    "symbol": "paymentDeposits",
    "sourceTable": "payment_deposits",
    "columnCount": 17,
    "tenantScoped": false
  },
  {
    "symbol": "pendingCompanies",
    "sourceTable": "pending_companies",
    "columnCount": 21,
    "tenantScoped": false
  },
  {
    "symbol": "creditTransactions",
    "sourceTable": "credit_transactions",
    "columnCount": 10,
    "tenantScoped": false
  },
  {
    "symbol": "accountNotifications",
    "sourceTable": "account_notifications",
    "columnCount": 10,
    "tenantScoped": false
  },
  {
    "symbol": "conversations",
    "sourceTable": "conversations",
    "columnCount": 14,
    "tenantScoped": false
  },
  {
    "symbol": "messages",
    "sourceTable": "messages",
    "columnCount": 10,
    "tenantScoped": false
  },
  {
    "symbol": "staffChatConversations",
    "sourceTable": "staff_chat_conversations",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "staffChatParticipants",
    "sourceTable": "staff_chat_participants",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "staffChatMessages",
    "sourceTable": "staff_chat_messages",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "storageAlerts",
    "sourceTable": "storage_alerts",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "adminAuditLogs",
    "sourceTable": "admin_audit_logs",
    "columnCount": 8,
    "tenantScoped": false
  },
  {
    "symbol": "adminSessions",
    "sourceTable": "admin_sessions",
    "columnCount": 8,
    "tenantScoped": false
  },
  {
    "symbol": "adminRateLimits",
    "sourceTable": "admin_rate_limits",
    "columnCount": 5,
    "tenantScoped": false
  },
  {
    "symbol": "systemSettings",
    "sourceTable": "system_settings",
    "columnCount": 7,
    "tenantScoped": false
  },
  {
    "symbol": "couponCodes",
    "sourceTable": "coupon_codes",
    "columnCount": 15,
    "tenantScoped": false
  },
  {
    "symbol": "superAdmins",
    "sourceTable": "super_admins",
    "columnCount": 12,
    "tenantScoped": false
  },
  {
    "symbol": "users",
    "sourceTable": "users",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "warehouses",
    "sourceTable": "warehouses",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "userWarehouses",
    "sourceTable": "user_warehouses",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "warehouseStock",
    "sourceTable": "warehouse_stock",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "stockTransfers",
    "sourceTable": "stock_transfers",
    "columnCount": 21,
    "tenantScoped": true
  },
  {
    "symbol": "stockTransferItems",
    "sourceTable": "stock_transfer_items",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "posProfiles",
    "sourceTable": "pos_profiles",
    "columnCount": 27,
    "tenantScoped": true
  },
  {
    "symbol": "posProfilePaymentMethods",
    "sourceTable": "pos_profile_payment_methods",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "posProfileUsers",
    "sourceTable": "pos_profile_users",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "posProfileItemGroups",
    "sourceTable": "pos_profile_item_groups",
    "columnCount": 4,
    "tenantScoped": true
  },
  {
    "symbol": "posOpeningEntries",
    "sourceTable": "pos_opening_entries",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "posOpeningBalances",
    "sourceTable": "pos_opening_balances",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "posClosingEntries",
    "sourceTable": "pos_closing_entries",
    "columnCount": 19,
    "tenantScoped": true
  },
  {
    "symbol": "posClosingReconciliation",
    "sourceTable": "pos_closing_reconciliation",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "loyaltyPrograms",
    "sourceTable": "loyalty_programs",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "customers",
    "sourceTable": "customers",
    "columnCount": 40,
    "tenantScoped": true
  },
  {
    "symbol": "customerCreditTransactions",
    "sourceTable": "customer_credit_transactions",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleMakes",
    "sourceTable": "vehicle_makes",
    "columnCount": 4,
    "tenantScoped": false
  },
  {
    "symbol": "vehicleModels",
    "sourceTable": "vehicle_models",
    "columnCount": 4,
    "tenantScoped": false
  },
  {
    "symbol": "vehicleTypes",
    "sourceTable": "vehicle_types",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleTypeDiagramViews",
    "sourceTable": "vehicle_type_diagram_views",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "vehicles",
    "sourceTable": "vehicles",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleOwnershipHistory",
    "sourceTable": "vehicle_ownership_history",
    "columnCount": 13,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleInventory",
    "sourceTable": "vehicle_inventory",
    "columnCount": 41,
    "tenantScoped": true
  },
  {
    "symbol": "testDrives",
    "sourceTable": "test_drives",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "tradeInVehicles",
    "sourceTable": "trade_in_vehicles",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "financingOptions",
    "sourceTable": "financing_options",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleSaleDetails",
    "sourceTable": "vehicle_sale_details",
    "columnCount": 22,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleWarranties",
    "sourceTable": "vehicle_warranties",
    "columnCount": 16,
    "tenantScoped": true
  },
  {
    "symbol": "dealers",
    "sourceTable": "dealers",
    "columnCount": 22,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleImports",
    "sourceTable": "vehicle_imports",
    "columnCount": 47,
    "tenantScoped": true
  },
  {
    "symbol": "dealerAllocations",
    "sourceTable": "dealer_allocations",
    "columnCount": 16,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleExpenses",
    "sourceTable": "vehicle_expenses",
    "columnCount": 17,
    "tenantScoped": true
  },
  {
    "symbol": "dealershipInspections",
    "sourceTable": "dealership_inspections",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "dealerPayments",
    "sourceTable": "dealer_payments",
    "columnCount": 27,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleDocuments",
    "sourceTable": "vehicle_documents",
    "columnCount": 22,
    "tenantScoped": true
  },
  {
    "symbol": "categories",
    "sourceTable": "categories",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "items",
    "sourceTable": "items",
    "columnCount": 47,
    "tenantScoped": true
  },
  {
    "symbol": "stockMovements",
    "sourceTable": "stock_movements",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "partCompatibility",
    "sourceTable": "part_compatibility",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "serviceTypeGroups",
    "sourceTable": "service_type_groups",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "serviceTypes",
    "sourceTable": "service_types",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "laborGuides",
    "sourceTable": "labor_guides",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "workOrders",
    "sourceTable": "work_orders",
    "columnCount": 26,
    "tenantScoped": true
  },
  {
    "symbol": "workOrderServices",
    "sourceTable": "work_order_services",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "workOrderParts",
    "sourceTable": "work_order_parts",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "workOrderAssignmentHistory",
    "sourceTable": "work_order_assignment_history",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "coreReturns",
    "sourceTable": "core_returns",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionTemplates",
    "sourceTable": "inspection_templates",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionCategories",
    "sourceTable": "inspection_categories",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionChecklistItems",
    "sourceTable": "inspection_checklist_items",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "vehicleInspections",
    "sourceTable": "vehicle_inspections",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionResponses",
    "sourceTable": "inspection_responses",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionDamageMarks",
    "sourceTable": "inspection_damage_marks",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "inspectionPhotos",
    "sourceTable": "inspection_photos",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "appointments",
    "sourceTable": "appointments",
    "columnCount": 20,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceCompanies",
    "sourceTable": "insurance_companies",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceAssessors",
    "sourceTable": "insurance_assessors",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceEstimates",
    "sourceTable": "insurance_estimates",
    "columnCount": 37,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceEstimateItems",
    "sourceTable": "insurance_estimate_items",
    "columnCount": 19,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceEstimateRevisions",
    "sourceTable": "insurance_estimate_revisions",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "activityLogs",
    "sourceTable": "activity_logs",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "documentComments",
    "sourceTable": "document_comments",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "estimateTemplates",
    "sourceTable": "estimate_templates",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "insuranceEstimateAttachments",
    "sourceTable": "insurance_estimate_attachments",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "sales",
    "sourceTable": "sales",
    "columnCount": 29,
    "tenantScoped": true
  },
  {
    "symbol": "saleItems",
    "sourceTable": "sale_items",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "payments",
    "sourceTable": "payments",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "refunds",
    "sourceTable": "refunds",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "heldSales",
    "sourceTable": "held_sales",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "tableGroups",
    "sourceTable": "table_groups",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "tableGroupMembers",
    "sourceTable": "table_group_members",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "restaurantTables",
    "sourceTable": "restaurant_tables",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "modifierGroups",
    "sourceTable": "modifier_groups",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "modifiers",
    "sourceTable": "modifiers",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "modifierGroupItems",
    "sourceTable": "modifier_group_items",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "restaurantOrders",
    "sourceTable": "restaurant_orders",
    "columnCount": 27,
    "tenantScoped": true
  },
  {
    "symbol": "restaurantOrderItems",
    "sourceTable": "restaurant_order_items",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "kitchenOrders",
    "sourceTable": "kitchen_orders",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "kitchenOrderItems",
    "sourceTable": "kitchen_order_items",
    "columnCount": 4,
    "tenantScoped": true
  },
  {
    "symbol": "recipes",
    "sourceTable": "recipes",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "recipeIngredients",
    "sourceTable": "recipe_ingredients",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "wasteLog",
    "sourceTable": "waste_log",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "reservations",
    "sourceTable": "reservations",
    "columnCount": 25,
    "tenantScoped": true
  },
  {
    "symbol": "layaways",
    "sourceTable": "layaways",
    "columnCount": 19,
    "tenantScoped": true
  },
  {
    "symbol": "layawayItems",
    "sourceTable": "layaway_items",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "layawayPayments",
    "sourceTable": "layaway_payments",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "giftCards",
    "sourceTable": "gift_cards",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "giftCardTransactions",
    "sourceTable": "gift_card_transactions",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "loyaltyTiers",
    "sourceTable": "loyalty_tiers",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "loyaltyTransactions",
    "sourceTable": "loyalty_transactions",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "commissionRates",
    "sourceTable": "commission_rates",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "commissions",
    "sourceTable": "commissions",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "commissionPayouts",
    "sourceTable": "commission_payouts",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "employeeProfiles",
    "sourceTable": "employee_profiles",
    "columnCount": 31,
    "tenantScoped": true
  },
  {
    "symbol": "salaryComponents",
    "sourceTable": "salary_components",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "salaryStructures",
    "sourceTable": "salary_structures",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "salaryStructureComponents",
    "sourceTable": "salary_structure_components",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "salarySlips",
    "sourceTable": "salary_slips",
    "columnCount": 35,
    "tenantScoped": true
  },
  {
    "symbol": "salarySlipComponents",
    "sourceTable": "salary_slip_components",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "payrollRuns",
    "sourceTable": "payroll_runs",
    "columnCount": 23,
    "tenantScoped": true
  },
  {
    "symbol": "employeeAdvances",
    "sourceTable": "employee_advances",
    "columnCount": 32,
    "tenantScoped": true
  },
  {
    "symbol": "advanceRecoveryRecords",
    "sourceTable": "advance_recovery_records",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "moduleAccess",
    "sourceTable": "module_access",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "customRoles",
    "sourceTable": "custom_roles",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "rolePermissionOverrides",
    "sourceTable": "role_permission_overrides",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "dayEndSessions",
    "sourceTable": "day_end_sessions",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "suppliers",
    "sourceTable": "suppliers",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "purchases",
    "sourceTable": "purchases",
    "columnCount": 27,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseItems",
    "sourceTable": "purchase_items",
    "columnCount": 13,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseOrders",
    "sourceTable": "purchase_orders",
    "columnCount": 20,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseOrderItems",
    "sourceTable": "purchase_order_items",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "purchasePayments",
    "sourceTable": "purchase_payments",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "supplierBalanceAudit",
    "sourceTable": "supplier_balance_audit",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "itemSupplierCosts",
    "sourceTable": "item_supplier_costs",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "itemCostHistory",
    "sourceTable": "item_cost_history",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseReceipts",
    "sourceTable": "purchase_receipts",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseReceiptItems",
    "sourceTable": "purchase_receipt_items",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "stockTakes",
    "sourceTable": "stock_takes",
    "columnCount": 20,
    "tenantScoped": true
  },
  {
    "symbol": "stockTakeItems",
    "sourceTable": "stock_take_items",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "itemBatches",
    "sourceTable": "item_batches",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "itemSerialNumbers",
    "sourceTable": "item_serial_numbers",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "serialNumberMovements",
    "sourceTable": "serial_number_movements",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseRequisitions",
    "sourceTable": "purchase_requisitions",
    "columnCount": 20,
    "tenantScoped": true
  },
  {
    "symbol": "purchaseRequisitionItems",
    "sourceTable": "purchase_requisition_items",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "supplierQuotations",
    "sourceTable": "supplier_quotations",
    "columnCount": 21,
    "tenantScoped": true
  },
  {
    "symbol": "supplierQuotationItems",
    "sourceTable": "supplier_quotation_items",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "settings",
    "sourceTable": "settings",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "files",
    "sourceTable": "files",
    "columnCount": 30,
    "tenantScoped": true
  },
  {
    "symbol": "fileVersions",
    "sourceTable": "file_versions",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "collections",
    "sourceTable": "collections",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "collectionFiles",
    "sourceTable": "collection_files",
    "columnCount": 5,
    "tenantScoped": false
  },
  {
    "symbol": "fileAuditLogs",
    "sourceTable": "file_audit_logs",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "smsSettings",
    "sourceTable": "sms_settings",
    "columnCount": 23,
    "tenantScoped": true
  },
  {
    "symbol": "emailSettings",
    "sourceTable": "email_settings",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "notificationTemplates",
    "sourceTable": "notification_templates",
    "columnCount": 13,
    "tenantScoped": true
  },
  {
    "symbol": "notificationLogs",
    "sourceTable": "notification_logs",
    "columnCount": 24,
    "tenantScoped": true
  },
  {
    "symbol": "notificationUsage",
    "sourceTable": "notification_usage",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "workspaceConfigs",
    "sourceTable": "workspace_configs",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "salesOrders",
    "sourceTable": "sales_orders",
    "columnCount": 25,
    "tenantScoped": true
  },
  {
    "symbol": "salesOrderItems",
    "sourceTable": "sales_order_items",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "payhereTransactions",
    "sourceTable": "payhere_transactions",
    "columnCount": 22,
    "tenantScoped": false
  },
  {
    "symbol": "lockoutEvents",
    "sourceTable": "lockout_events",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "exchangeRateCache",
    "sourceTable": "exchange_rate_cache",
    "columnCount": 6,
    "tenantScoped": false
  },
  {
    "symbol": "fiscalYears",
    "sourceTable": "fiscal_years",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "chartOfAccounts",
    "sourceTable": "chart_of_accounts",
    "columnCount": 13,
    "tenantScoped": true
  },
  {
    "symbol": "glEntries",
    "sourceTable": "gl_entries",
    "columnCount": 17,
    "tenantScoped": true
  },
  {
    "symbol": "accountingSettings",
    "sourceTable": "accounting_settings",
    "columnCount": 32,
    "tenantScoped": true
  },
  {
    "symbol": "journalEntries",
    "sourceTable": "journal_entries",
    "columnCount": 16,
    "tenantScoped": true
  },
  {
    "symbol": "journalEntryItems",
    "sourceTable": "journal_entry_items",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "recurringJournalTemplates",
    "sourceTable": "recurring_journal_templates",
    "columnCount": 15,
    "tenantScoped": true
  },
  {
    "symbol": "paymentAllocations",
    "sourceTable": "payment_allocations",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "costCenters",
    "sourceTable": "cost_centers",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "bankAccounts",
    "sourceTable": "bank_accounts",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "bankTransactions",
    "sourceTable": "bank_transactions",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "budgets",
    "sourceTable": "budgets",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "budgetItems",
    "sourceTable": "budget_items",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "taxTemplates",
    "sourceTable": "tax_templates",
    "columnCount": 6,
    "tenantScoped": true
  },
  {
    "symbol": "taxTemplateItems",
    "sourceTable": "tax_template_items",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "periodClosingVouchers",
    "sourceTable": "period_closing_vouchers",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "modesOfPayment",
    "sourceTable": "modes_of_payment",
    "columnCount": 9,
    "tenantScoped": true
  },
  {
    "symbol": "paymentTerms",
    "sourceTable": "payment_terms",
    "columnCount": 11,
    "tenantScoped": true
  },
  {
    "symbol": "paymentTermsTemplates",
    "sourceTable": "payment_terms_templates",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "paymentTermsTemplateItems",
    "sourceTable": "payment_terms_template_items",
    "columnCount": 5,
    "tenantScoped": true
  },
  {
    "symbol": "paymentSchedules",
    "sourceTable": "payment_schedules",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "paymentEntries",
    "sourceTable": "payment_entries",
    "columnCount": 27,
    "tenantScoped": true
  },
  {
    "symbol": "paymentEntryReferences",
    "sourceTable": "payment_entry_references",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "paymentEntryDeductions",
    "sourceTable": "payment_entry_deductions",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "paymentLedger",
    "sourceTable": "payment_ledger",
    "columnCount": 12,
    "tenantScoped": true
  },
  {
    "symbol": "paymentRequests",
    "sourceTable": "payment_requests",
    "columnCount": 18,
    "tenantScoped": true
  },
  {
    "symbol": "dunningTypes",
    "sourceTable": "dunning_types",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "dunnings",
    "sourceTable": "dunnings",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "cancellationReasons",
    "sourceTable": "cancellation_reasons",
    "columnCount": 7,
    "tenantScoped": true
  },
  {
    "symbol": "emailVerificationOtps",
    "sourceTable": "email_verification_otps",
    "columnCount": 8,
    "tenantScoped": false
  },
  {
    "symbol": "aiErrorLogs",
    "sourceTable": "ai_error_logs",
    "columnCount": 22,
    "tenantScoped": true
  },
  {
    "symbol": "aiAlerts",
    "sourceTable": "ai_alerts",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "aiChatMessages",
    "sourceTable": "ai_chat_messages",
    "columnCount": 8,
    "tenantScoped": true
  },
  {
    "symbol": "letterHeads",
    "sourceTable": "letter_heads",
    "columnCount": 13,
    "tenantScoped": true
  },
  {
    "symbol": "printTemplates",
    "sourceTable": "print_templates",
    "columnCount": 19,
    "tenantScoped": true
  },
  {
    "symbol": "labelTemplates",
    "sourceTable": "label_templates",
    "columnCount": 14,
    "tenantScoped": true
  },
  {
    "symbol": "savedReports",
    "sourceTable": "saved_reports",
    "columnCount": 10,
    "tenantScoped": true
  },
  {
    "symbol": "setupProgress",
    "sourceTable": "setup_progress",
    "columnCount": 7,
    "tenantScoped": true
  }
] as const;

export const SOURCE_SCHEMA_TABLE_COUNT = 210;

/** Original Smart ERP tables intentionally provided by Grobaltech core instead. */
export const SOURCE_SCHEMA_PLATFORM_OWNED_TABLES = Object.freeze(["accounts","account_sessions","pricing_tiers","tenants","subscription_plans","subscription_payments","account_tenants","staff_invites","subscriptions","account_subscription_credits","tenant_usage","billing_invoices","payment_deposits","pending_companies","credit_transactions","account_notifications","admin_audit_logs","admin_sessions","admin_rate_limits","super_admins","users","lockout_events","email_verification_otps"] as const);

const FOUNDATION_SET = new Set<string>(BUSINESS_SUITE_FOUNDATION_TABLES);

export function isBusinessSuiteFoundationTable(
  tableName: string,
): tableName is BusinessSuiteTableName {
  return FOUNDATION_SET.has(tableName);
}

/** Throws rather than silently querying an original table that is not provisioned yet. */
export function assertBusinessSuiteFoundationTable(
  tableName: string,
): asserts tableName is BusinessSuiteTableName {
  if (!isBusinessSuiteFoundationTable(tableName)) {
    throw new Error(`Business Suite table "${tableName}" is not in the current Supabase foundation schema.`);
  }
}
