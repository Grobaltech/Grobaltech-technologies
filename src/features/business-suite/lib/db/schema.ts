/**
 * Supabase-native Business Suite schema registry.
 *
 * This inventory records the 210 Drizzle tables in the original Smart ERP
 * source. It is not a claim that every source table has been migrated.
 * Only entries in BUSINESS_SUITE_TABLES below are currently provisioned
 * by committed Business Suite migrations.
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
