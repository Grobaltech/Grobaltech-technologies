# Inventory & Assets

The Inventory module manages the school's supply catalogue, stores, stock ledger, suppliers, purchase requests, fixed assets and maintenance records.

## Module structure

- `SchoolInventory.tsx`: inventory and asset workspace
- `services/inventory.service.ts`: tenant-scoped Supabase data access and operations
- `index.ts`: public module exports

## Capabilities

- Catalogue categories and stock items with SKU, unit of measure and reorder levels.
- Multiple stores with store codes, locations and custodians.
- Supplier directory and contact records.
- Append-only stock ledger for opening balances, receipts, issues, returns and adjustments.
- On-hand stock by item and store, with low-stock alerts.
- Purchase requests, item lines, leadership approval/rejection and store receipt workflow.
- Fixed asset register with acquisition cost, current value, condition and location.
- Asset repair, servicing, inspection and maintenance history.

## Staff roles

- `storekeeper`: manages stores, catalogue records and stock movements.
- `procurement_officer`: manages suppliers and submits purchase requests.
- `asset_manager`: maintains the fixed asset register and maintenance records.
- School Director, Headteacher and platform administrators retain oversight and purchase approval authority.

Staff appointments use the existing school role appointment RPC. Appointment hierarchy restrictions remain in force.

## Data and security

- Uses the existing central Supabase project and school membership system.
- All inventory records carry `school_id`, with tenant-consistent foreign keys and Row Level Security.
- Stock movements are append-only; a database trigger prevents stock issues and negative adjustments from exceeding available stock in a store.
- No parallel learner registry, separate Worker, D1 database or hardcoded demo-school dependency is introduced.

## Future extensions

Purchase order generation, goods-received notes, stock transfers between stores, barcode scanning, depreciation schedules, disposal approvals and supplier invoice matching can extend this foundation.
