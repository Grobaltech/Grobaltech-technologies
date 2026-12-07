# Inventory Management

This folder owns inventory catalogue management, stock balances, stock adjustments and the stock movement audit trail.

## Structure
- components/: inventory summary, catalogue and movement-history components
- config/: movement types and inventory section configuration
- pages/: inventory workspace page
- types/: product tracking, branch balance, category and movement contracts

## Planned responsibilities
- Product/service catalogue, categories, SKU and barcode references
- Units of measure and item tracking modes
- Branch-specific stock balances and reorder levels
- Opening balances and controlled stock adjustments
- Branch-to-branch transfers
- Purchase receipts, sales deductions, returns and write-offs
- Auditable stock movement history and valuation groundwork

## Integration and safety
Use the existing Grobaltech Supabase project, authentication and tenant model. Every inventory record must be tenant-scoped and protected by database RLS. Branch access must be enforced in the database, not only hidden in the UI.

The POS migration provides an initial product catalogue table, not a complete stock ledger. Do not use it as a source of on-hand quantities. A dedicated movement ledger and balance strategy are required before stock figures, adjustments, transfers or deductions can be enabled.

No new database, D1, standalone Worker or authentication system. Do not fabricate sample balances or transactions.
