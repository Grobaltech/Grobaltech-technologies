import { businessSuiteCategories } from '../../../overview/businessSuiteCategories'
import type { SettingsSectionKey } from '../types/settings'
export const settingsSections: Array<{ key: SettingsSectionKey; label: string; description: string }> = [
  { key: 'company', label: 'Company profile', description: 'Legal identity, contact details and business address.' },
  { key: 'regional', label: 'Regional preferences', description: 'Currency, language, time zone and number formats.' },
  { key: 'business', label: 'Business configuration', description: 'Category-specific options and enabled modules.' },
  { key: 'branches', label: 'Branches & locations', description: 'Business locations, branch codes and operating status.' },
  { key: 'receipt', label: 'Receipts & documents', description: 'Receipt identity, print layout and footer details.' },
  { key: 'tax', label: 'Tax configuration', description: 'Tax registration, pricing mode and configured rates.' },
  { key: 'efris', label: 'URA EFRIS integration', description: 'Fiscal invoice connection, taxpayer setup and compliance status.' },
  { key: 'preferences', label: 'Workspace preferences', description: 'Notifications and operational approval controls.' },
]
export const businessCategoryOptions = businessSuiteCategories.map(({ key, name, summary }) => ({ key, name, summary }))
export const regionalSettingGuidance = [
  'Select the currency used by this business; existing transactions must retain their original currency.',
  'Choose the business time zone so reporting periods and transaction dates remain consistent.',
  'Date and number formats affect display only; they must not alter stored numeric values or timestamps.',
]
