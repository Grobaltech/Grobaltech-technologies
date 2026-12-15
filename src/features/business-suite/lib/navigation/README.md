# Business Suite navigation

Converted the original Smart ERP `src/lib/navigation/module-sidebar.ts` into the React feature library.

The module preserves:
- All 13 top-level module tabs.
- Route-to-module matching and detail-page detection.
- All original sidebar sections and links for stock, selling, barcode/labels, buying, auto service, dealership, restaurant, accounting, HR, self-service, reports and settings.
- Business-type filtering for supermarket, restaurant, auto service and dealership.
- Role permission filtering using the Business Suite permission registry.
- Optional module-access callback filtering.
- Business-type terminology overrides for products, menu items, departments, parts, vehicles, customers/guests/buyers and sales/bills/invoices.

The navigation configuration describes available links; it does not create routes or pages. Routes must be registered by the feature router, and server-side Supabase RLS remains the security boundary. The source used Next.js `/c/[slug]` and subdomain paths; its path normalization for `/c/:slug` and clean subdomain URLs is retained for compatibility with the current workspace routing strategy.
