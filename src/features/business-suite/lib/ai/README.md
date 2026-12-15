# Business Suite AI utilities

Original Smart ERP source folder: `ravindu2012/retail-smart-erp/src/lib/ai/`.

## Source inventory

The original GitHub folder currently contains **eight** files (not nine):

- `chat-tools.ts`
- `error-logger.ts`
- `gemini.ts`
- `prompts.ts`
- `smart-warnings.ts`
- `system-knowledge.ts`

## Converted in this pass

- `prompts.ts` — original prompt templates retained and updated to describe the React/Supabase Business Suite runtime.
- `smart-warnings.ts` — original pure rule-based warning engine retained.
- `system-knowledge.ts` — original page, feature and workflow knowledge retained; permission checks are mapped to Business Suite capabilities.
- `anomaly-detector.ts` — original anomaly rules retained; alert persistence and duplicate-sale lookup use tenant-scoped Supabase tables.
- `calculation-auditor.ts` — original sale and work-order calculation checks retained; discrepancies are persisted as tenant-scoped Supabase alerts.
- `gemini.ts` — provider calls moved behind the Business Suite Supabase Edge Function so provider keys are never shipped to the browser.

## Conversion status and module dependencies

All eight original source files now have React/Supabase counterparts.

- `chat-tools.ts` retains all 37 original tool definitions and the original catalog/keyword-selection/parser helpers. Nine data-query handlers currently execute against the Business Suite POS/accounting schema. The other module-specific handlers return an explicit availability message until their underlying purchasing, inventory, work-order, restaurant, HR, dealership, customer, and loyalty tables are ported. This avoids querying nonexistent tables or fabricating results.
- `error-logger.ts` uses tenant-scoped error storage, 24-hour fingerprint deduplication, sensitive-context filtering, and optional AI analysis.
- `anomaly-detector.ts` uses `business_suite_sales.customer_id` for duplicate detection. The customer master table and its foreign-key relationship are part of the later customer module conversion.

They will be adapted after the corresponding Business Suite tables and module data contracts exist. Their original functionality will not be replaced with empty client-side stubs or queries against guessed tables.

## AI provider configuration

Apply the committed AI migrations before use. Configure `DEEPSEEK_API_KEY` and/or `GEMINI_API_KEY` as Supabase Edge Function secrets and set `grobaltech_tenants.business_suite_ai_enabled` to true for workspaces that have explicitly enabled AI. The Edge Function uses DeepSeek first and Gemini model fallback, matching the source provider order. It validates the signed-in user and active Business Suite tenant membership before calling a provider.
