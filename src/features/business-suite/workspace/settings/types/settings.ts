import type { BusinessCategory } from '../../../overview/businessSuiteCategories'
export interface CompanyProfileSettings {legalName:string;tradingName:string;registrationNumber:string;taxIdentificationNumber:string;email:string;phone:string;website:string;address:string}
export interface RegionalSettings {currencyCode:string;locale:string;timeZone:string;dateFormat:string;numberFormat:string}
export interface BusinessCategorySettings {category:BusinessCategory['key'];enabledModules:string[];categoryOptions:Record<string,string|number|boolean>}
export interface BranchSettings {id:string;name:string;code:string;address:string;phone:string;status:'active'|'inactive';isHeadOffice:boolean}
export interface ReceiptSettings {receiptTitle:string;footerMessage:string;showCompanyAddress:boolean;showTaxBreakdown:boolean;paperWidth:'58mm'|'80mm'|'a4'}
export interface TaxSettings {
 taxName:string;registrationNumber:string;inclusivePricing:boolean
 rates:Array<{id:string;label:string;rate:number;active:boolean}>
 legalStructure?:'sole_proprietor'|'partnership'|'company'|'other'
 vatRegistrationStatus?:'registered'|'not_registered'|'under_review'
 incomeTaxRegime?:'normal'|'presumptive'|'exempt'|'pending_review'
 annualTurnoverEstimate?:number|null
 taxYearStartMonth?:number
}
export interface WorkspacePreferenceSettings {lowStockNotifications:boolean;emailNotifications:boolean;approvalRequiredForDiscounts:boolean;approvalRequiredForStockAdjustments:boolean}
export interface BusinessSuiteSettings {tenantId:string;company:CompanyProfileSettings;regional:RegionalSettings;business:BusinessCategorySettings;branches:BranchSettings[];receipt:ReceiptSettings;tax:TaxSettings;preferences:WorkspacePreferenceSettings}
export type SettingsSectionKey='company'|'regional'|'business'|'branches'|'receipt'|'tax'|'efris'|'preferences'
