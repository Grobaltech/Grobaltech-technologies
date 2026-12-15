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

## Remaining source files

The following source files still depend on original ERP data areas that have not yet been ported:

- `chat-tools.ts` — the original catalog queries sales, inventory, purchasing, accounting, work orders, restaurant, HR, dealership, and loyalty tables. Only the POS and accounting foundations exist in the current Business Suite schema, so its query layer must be converted as those module tables are added.
- `error-logger.ts` — requires tenant-aware error-log storage and deduplication functions.

They will be adapted after the corresponding Business Suite tables and module data contracts exist. Their original functionality will not be replaced with empty client-side stubs or queries against guessed tables.

## AI provider configuration

Configure `DEEPSEEK_API_KEY` and/or `GEMINI_API_KEY` as Supabase Edge Function secrets. The Edge Function uses DeepSeek first and Gemini model fallback, matching the source provider order. It validates the signed-in user and active Business Suite tenant membership before calling a provider.
