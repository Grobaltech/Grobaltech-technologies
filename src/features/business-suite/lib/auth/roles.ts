export type UserRole = 'owner' | 'manager' | 'cashier' | 'technician' | 'chef' | 'waiter' | 'system_manager' | 'accounts_manager' | 'sales_manager' | 'purchase_manager' | 'hr_manager' | 'stock_manager' | 'pos_user' | 'report_user' | 'dealer_sales'
export const ROLE_PERMISSIONS = {
  manageSettings:['owner','system_manager'], manageTenant:['owner'], manageUsers:['owner','manager','system_manager'],
  manageItems:['owner','manager','stock_manager'], manageCategories:['owner','manager','stock_manager'], manageInventory:['owner','manager','stock_manager'],
  manageServiceTypes:['owner','manager'], manageVehicleTypes:['owner','manager'], manageInspectionTemplates:['owner','manager'], manageVehicles:['owner','manager','technician'],
  manageWorkOrders:['owner','manager','technician'], deleteWorkOrders:['owner','manager'], invoiceWorkOrders:['owner','manager','cashier'],
  createSales:['owner','manager','cashier','waiter','sales_manager','dealer_sales','pos_user'], voidSales:['owner','manager','sales_manager'], processReturns:['owner','manager','sales_manager'], manageSales:['owner','manager','sales_manager'],
  managePurchases:['owner','manager','purchase_manager'], createRequisitions:['owner','manager','cashier','technician','purchase_manager'], approveRequisitions:['owner','manager','purchase_manager'],
  manageCustomers:['owner','manager','cashier','waiter','sales_manager','dealer_sales'], manageCustomerCredit:['owner','manager','sales_manager'],
  manageAppointments:['owner','manager','technician','cashier','waiter'], manageRestaurantOrders:['owner','manager','chef','waiter'], manageTables:['owner','manager','chef','waiter'],
  manageInsuranceEstimates:['owner','manager'], manageInsuranceCompanies:['owner','manager'],
  manageFiles:['owner','manager','system_manager'], uploadFiles:['owner','manager','cashier','technician','chef','waiter','system_manager'], deleteFiles:['owner','manager','system_manager'],
  viewReports:['owner','manager','sales_manager','purchase_manager','hr_manager','stock_manager','report_user'],
  manageCommissions:['owner','manager','sales_manager'], manageDealers:['owner','manager','dealer_sales'], managePOS:['owner','manager','pos_user','cashier','sales_manager'],
  managePrintTemplates:['owner','manager','system_manager'], viewActivityLogs:['owner','manager','system_manager'], manageSavedReports:['owner','manager','report_user'],
  viewAccounting:['owner','manager','accounts_manager'], manageAccounting:['owner','manager','accounts_manager'],
  manageEmployees:['owner','manager','hr_manager'], manageSalaryComponents:['owner','hr_manager'], processPayroll:['owner','hr_manager'], viewPayroll:['owner','manager','hr_manager'],
  viewOwnPaySlips:['owner','manager','cashier','technician','chef','waiter','hr_manager','sales_manager','purchase_manager','stock_manager','dealer_sales','system_manager','accounts_manager','pos_user','report_user'],
  viewOwnCommissions:['owner','manager','cashier','technician','chef','waiter','sales_manager','dealer_sales','accounts_manager','pos_user'],
  requestAdvance:['owner','manager','cashier','technician','chef','waiter','hr_manager','sales_manager','purchase_manager','stock_manager','dealer_sales','system_manager','accounts_manager','pos_user','report_user'],
  approveAdvances:['owner','manager','hr_manager'], disburseAdvances:['owner','hr_manager'], manageModuleAccess:['owner'],
} as const
export type Permission = keyof typeof ROLE_PERMISSIONS
export const PERMISSION_CATEGORIES: Record<string, Permission[]> = {
  'Settings & System':['manageSettings','manageTenant','manageModuleAccess'], 'User Management':['manageUsers'],
  Inventory:['manageItems','manageCategories','manageInventory'], Sales:['createSales','voidSales','processReturns','manageSales','managePOS'],
  Purchases:['managePurchases','createRequisitions','approveRequisitions'], Customers:['manageCustomers','manageCustomerCredit'],
  'Auto Service':['manageServiceTypes','manageVehicleTypes','manageVehicles','manageWorkOrders','deleteWorkOrders','invoiceWorkOrders','manageInspectionTemplates','manageInsuranceEstimates','manageInsuranceCompanies'],
  Restaurant:['manageRestaurantOrders','manageTables','manageAppointments'], Accounting:['viewAccounting','manageAccounting'],
  'HR & Payroll':['manageEmployees','manageSalaryComponents','processPayroll','viewPayroll','viewOwnPaySlips','requestAdvance','approveAdvances','disburseAdvances'],
  'Files & Reports':['manageFiles','uploadFiles','deleteFiles','viewReports','viewActivityLogs','manageSavedReports','managePrintTemplates'],
  'Commissions & Dealers':['manageCommissions','manageDealers','viewOwnCommissions'],
}
export const PERMISSION_LABELS: Record<Permission,string> = {
  manageSettings:'Manage Settings',manageTenant:'Manage Tenant',manageModuleAccess:'Manage Module Access',manageUsers:'Manage Users',
  manageItems:'Manage Items',manageCategories:'Manage Categories',manageInventory:'Manage Inventory',manageServiceTypes:'Manage Service Types',
  manageVehicleTypes:'Manage Vehicle Types',manageInspectionTemplates:'Manage Inspection Templates',manageVehicles:'Manage Vehicles',
  manageWorkOrders:'Manage Work Orders',deleteWorkOrders:'Delete Work Orders',invoiceWorkOrders:'Invoice Work Orders',
  createSales:'Create Sales',voidSales:'Void Sales',processReturns:'Process Returns',manageSales:'Manage Sales',
  managePurchases:'Manage Purchases',createRequisitions:'Create Requisitions',approveRequisitions:'Approve Requisitions',
  manageCustomers:'Manage Customers',manageCustomerCredit:'Manage Customer Credit',manageAppointments:'Manage Appointments',
  manageRestaurantOrders:'Manage Restaurant Orders',manageTables:'Manage Tables',manageInsuranceEstimates:'Manage Insurance Estimates',
  manageInsuranceCompanies:'Manage Insurance Companies',manageFiles:'Manage Files',uploadFiles:'Upload Files',deleteFiles:'Delete Files',
  viewReports:'View Reports',manageCommissions:'Manage Commissions',manageDealers:'Manage Dealers',managePOS:'Manage POS',
  managePrintTemplates:'Manage Print Templates',viewActivityLogs:'View Activity Logs',manageSavedReports:'Manage Saved Reports',
  viewAccounting:'View Accounting',manageAccounting:'Manage Accounting',manageEmployees:'Manage Employees',manageSalaryComponents:'Manage Salary Components',
  processPayroll:'Process Payroll',viewPayroll:'View Payroll',viewOwnPaySlips:'View Own Pay Slips',viewOwnCommissions:'View Own Commissions',
  requestAdvance:'Request Advance',approveAdvances:'Approve Advances',disburseAdvances:'Disburse Advances',
}
export const OWNER_ONLY_PERMISSIONS: Permission[] = ['manageTenant','manageModuleAccess']
export const BUSINESS_TYPE_ROLES: Record<string,UserRole[]> = { restaurant:['chef','waiter'],auto_service:['technician'],dealership:['technician','dealer_sales'] }
export const BUSINESS_TYPE_CATEGORIES: Record<string,string[]> = { restaurant:['Restaurant'],auto_service:['Auto Service'],dealership:['Auto Service','Commissions & Dealers'] }
const ALL_ROLES: UserRole[] = ['owner','manager','system_manager','accounts_manager','sales_manager','purchase_manager','hr_manager','stock_manager','cashier','technician','chef','waiter','pos_user','report_user','dealer_sales']
export function getRolesForBusinessType(businessType:string):UserRole[] {
  const specific = new Set(Object.values(BUSINESS_TYPE_ROLES).flat())
  const allowed = new Set(BUSINESS_TYPE_ROLES[businessType] ?? [])
  return ALL_ROLES.filter(role => !specific.has(role) || allowed.has(role))
}
export function getCategoriesForBusinessType(businessType:string):Record<string,Permission[]> {
  const specific = new Set(Object.values(BUSINESS_TYPE_CATEGORIES).flat())
  const allowed = new Set(BUSINESS_TYPE_CATEGORIES[businessType] ?? [])
  return Object.fromEntries(Object.entries(PERMISSION_CATEGORIES).filter(([category]) => !specific.has(category) || allowed.has(category)))
}
export const ROLE_HIERARCHY: Record<UserRole,number> = {
 owner:100,manager:80,system_manager:70,accounts_manager:60,sales_manager:60,purchase_manager:60,hr_manager:60,stock_manager:60,
 cashier:40,technician:40,chef:40,waiter:40,pos_user:30,report_user:30,dealer_sales:40,
}
export function getRoleLevel(role:string):number { return ROLE_HIERARCHY[role as UserRole] ?? 0 }
export function canModifyUser(actorRole:string,targetCurrentRole:string,targetNewRole?:string):boolean {
 if(actorRole==='owner') return true
 if(targetCurrentRole==='owner') return false
 const actor=getRoleLevel(actorRole)
 if(getRoleLevel(targetCurrentRole)>actor) return false
 if(targetNewRole && (targetNewRole==='owner' || getRoleLevel(targetNewRole)>actor)) return false
 return true
}
let permissionLookup: ((tenantId:string,role:string,permission:string)=>boolean|undefined) | null = null
let customPermissionLookup: ((tenantId:string,roleId:string,permission:string)=>boolean|undefined) | null = null
let customBaseLookup: ((tenantId:string,roleId:string)=>string|undefined) | null = null
export function registerPermissionOverrides(fns:{getPermissionOverride:typeof permissionLookup;getCustomRolePermission:typeof customPermissionLookup;getCustomRoleBaseRole:typeof customBaseLookup}) {
 permissionLookup=fns.getPermissionOverride; customPermissionLookup=fns.getCustomRolePermission; customBaseLookup=fns.getCustomRoleBaseRole
}
export function hasPermission(role:string,permission:Permission,tenantId?:string,customRoleId?:string|null):boolean {
 if(!role) return false
 if(role==='owner' && !customRoleId) return true
 let effectiveRole=role
 if(tenantId && customRoleId) {
  const custom=customPermissionLookup?.(tenantId,customRoleId,permission)
  if(custom!==undefined) return custom
  effectiveRole=customBaseLookup?.(tenantId,customRoleId) ?? effectiveRole
 }
 const override=tenantId ? permissionLookup?.(tenantId,effectiveRole,permission) : undefined
 if(override!==undefined) return override
 return (ROLE_PERMISSIONS[permission] as readonly string[]).includes(effectiveRole)
}
export function hasRole(userRole:string,allowedRoles:UserRole[]):boolean { return !!userRole && allowedRoles.includes(userRole as UserRole) }
export function getEffectivePermissions(role:string,tenantId?:string,customRoleId?:string|null):Record<Permission,boolean> {
 return Object.fromEntries((Object.keys(ROLE_PERMISSIONS) as Permission[]).map(permission=>[permission,hasPermission(role,permission,tenantId,customRoleId)])) as Record<Permission,boolean>
}
export function requirePermission(session:{user:{role:string;tenantId?:string;customRoleId?:string|null}}|null,permission:Permission) {
 if(!session) return {status:401 as const,body:{error:'Unauthorized'}}
 if(!hasPermission(session.user.role,permission,session.user.tenantId,session.user.customRoleId)) return {status:403 as const,body:{error:'Insufficient permissions'}}
 return null
}
export function requireRole(session:{user:{role:string}}|null,allowedRoles:UserRole[]) {
 if(!session) return {status:401 as const,body:{error:'Unauthorized'}}
 if(!hasRole(session.user.role,allowedRoles)) return {status:403 as const,body:{error:'Insufficient permissions'}}
 return null
}
