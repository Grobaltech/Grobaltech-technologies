# Business Suite configuration

## Source conversion

| Original Smart ERP file | React destination | Status |
| --- | --- | --- |
| `src/lib/config/index.ts` | `src/features/business-suite/lib/config/index.ts` | Converted |

Preserves the source polling intervals, USD default, currency formatting helpers, and currency-code accessor. Currency helpers accept a currency configuration so tenant-specific currency settings can be supplied. The USD value remains only the legacy fallback; do not assume every tenant transacts in USD.

No database migration is required. Tenant currency settings still need to be wired from the Business Suite workspace settings into consuming screens/services.
