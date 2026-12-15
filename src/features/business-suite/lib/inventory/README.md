# Inventory serial numbers

Converted from the sole original file, `src/lib/inventory/serial-numbers.ts`.

The public API retains movement creation, availability validation, allocation, warehouse transfer, serial input parsing and duplicate detection. Database-changing and tenant-scoped reads call the trusted `business-suite-serial-numbers` Supabase Edge Function; no Drizzle database handle or direct client-side status updates are exposed.

## Required backend contract

The Edge Function is not yet implemented. It must authenticate the caller, verify active Business Suite tenant membership and permissions, and use atomic transactions/row locks for allocation and transfers. It must ensure serial IDs belong to the tenant and expected item/warehouse, reject invalid status transitions, and append movement rows in the same transaction as each update. Duplicate checks must be tenant + item scoped.

The existing platform schema's canonical item and warehouse table names/keys have not yet been confirmed, so this conversion deliberately does not invent foreign-key relationships. Confirm those tables before adding FK constraints or enabling the service. Until the Edge Function is implemented and deployed, these database operations are not live; serial range parsing is available locally.
