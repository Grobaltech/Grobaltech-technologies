# Grobaltech Business Suite — Next.js to React Transition Checklist

**Authoritative source:** uploaded `retail-smart-erp-main.zip` (Retail Smart ERP, version 1.0.7)
**React destination:** `src/features/business-suite/`
**Working branch:** `feature/business-suite-foundation`

## Transition rules

- Recreate the source natively in the existing React/Vite application; do not transplant the Next.js App Router.
- Preserve source workflows, terminology, business-type distinctions, permissions, validation, and user-facing behavior.
- Reuse Grobaltech's existing application architecture. Do not introduce a separate Worker, database, or Supabase project.
- This checklist tracks source-to-React parity, not database integration. No migrations are to be applied during this phase.
- Statuses describe the current React feature structure and implementation notes. A matching folder or page is not proof of full functional parity.

## Current React foundation

The branch currently contains 187 paths under `src/features/business-suite/` (including directories). The feature already has:

- Overview and category landing for Retail, Supermarket, Restaurant, Auto Service, and Vehicle Dealership.
- Shared tenant/workspace foundation and workspace navigation.
- Dedicated React foundations for Dashboard, Point of Sale, Inventory, Purchases, Sales, Customers, Suppliers, Accounting, Human Resources, Reports, Team, and Settings.
- Existing route/menu integration in the Grobaltech application.

The module screens are foundations, not yet verified as full source parity. Many write, export, report-generation, invitation, and settings actions remain intentionally inactive pending the later integration phase.

## Source inventory

The uploaded source contains 1,389 files under `src/`, including:

| Source area | Inventory |
|---|---:|
| Tenant-scoped App Router pages under `src/app/c/[slug]` | 207 |
| API route handlers under `src/app/api` | 545 |
| Shared dashboard route pages | 52 |
| Landing pages | 23 |
| Account pages | 24 |
| System-control pages | 16 |
| React components | 250 |
| Hooks | 22 |
| Library/support files | 185 |

The source also includes auth routes, setup wizard, middleware, database schema/migrations, scripts, E2E tests, stress tests, public assets, and configuration. These are part of the source audit; Next.js-specific infrastructure will be adapted rather than copied directly.

## Module-by-module status

| Original source area | Current React destination | Status | Audit note |
|---|---|---|---|
| Business-type landing pages and category configuration | `overview/` | Partially recreated | Five business types are represented; compare each original landing page and feature matrix for full content and behavior. |
| Tenant workspace shell, dashboard, navigation | `shared/`, `workspace/`, `workspace/dashboard/` | Partially recreated | Workspace and dashboard foundations exist; source shell, tenant routing, module visibility, and role-aware navigation need parity review. |
| POS, checkout, shifts and payments | `workspace/point-of-sale/` | Partially recreated | Catalogue/cart/payment foundations exist; source includes barcode scan, held sales, discounts, modifiers, serial/weight flows, table/order type, shift opening/closing, reconciliation, returns, and receipts. |
| Items, inventory and stock | `workspace/inventory/` | Partially recreated | Inventory catalogue/movement foundation exists; source also has stock takes, transfers, adjustments, reorder dashboard, departments, temperature zones, warehouses, serial numbers, and bulk price/stock operations. |
| Buying, purchases and procurement | `workspace/purchases/` | Partially recreated | Purchase workflow foundation exists; source also has purchase orders/receipts/requisitions, supplier quotations and comparison, receiving, and detailed document pages. |
| Selling, sales and sales orders | `workspace/sales/` | Partially recreated | Sales document/return foundation exists; verify full selling flow, sales orders, invoice detail, payment, refunds, and source-specific document actions. |
| Customers | `workspace/customers/` | Partially recreated | Directory, credit and activity foundations exist; verify full profile, contact/address, transaction, and API behavior. |
| Suppliers | `workspace/suppliers/` | Partially recreated | Directory, terms, invoices and performance foundations exist; supplier quotations and procurement interactions remain to be mapped. |
| Accounting and financial reports | `workspace/accounting/` | Partially recreated | Core accounting panels exist; source has extensive accounting pages and APIs, including journals, bank reconciliation, budgets, tax templates, and specialized reports. |
| HR and payroll | `workspace/human-resources/` | Partially recreated | Employee, attendance/leave, payroll and structure foundations exist; verify advances, salary components/structures/slips, payroll runs, employee self-service, and permissions. |
| Reports and exports | `workspace/reports/` | Partially recreated | Report catalogue/filter/export/governance foundations exist; source has a broader report/API surface and business-specific reports. |
| Team, roles and permissions | `workspace/team/` | Partially recreated | Team/roles/invitations foundations exist; verify source role set, custom roles, permission matrix, invitation acceptance, and scope behavior. |
| Company/workspace settings | `workspace/settings/` | Partially recreated | Company, regional, business, branch, receipt, tax and preferences foundations exist; source settings include many additional areas listed below. |
| Appointments | No dedicated module yet | Not started as a dedicated module | Source has appointment list/detail pages, calendar component, API routes, and Auto Service association. |
| Work orders and inspections | No dedicated module yet | Not started as a dedicated module | Source has work-order list/detail/inspection routes, components, estimate grids, audit/validation support, and APIs. |
| Insurance companies and estimates | No dedicated module yet | Not started as a dedicated module | Source has insurer/estimate list and detail pages, assessors, templates, attachments, and APIs. |
| Vehicle management and dealership | No dedicated module yet | Not started as a dedicated module | Source has vehicle inventory, imports, expenses, inspections, documents, warranties, sales, dealers, allocations, payments, financing, trade-ins, and test drives. |
| Restaurant operations | No dedicated module yet | Not started as a dedicated module | Source has kitchen display, orders, tables, floor plan, reservations, recipes, modifiers, waitstaff, deliveries, and waste log. |
| Barcode and label management | No dedicated module yet | Not started as a dedicated module | Source has barcode/serial pages, label templates/designer, print flows, settings, renderer and APIs. |
| Layaways and gift cards/loyalty | No complete dedicated module yet | Not started / partial coverage to verify | Source has layaway list/detail, gift cards, loyalty programs/transactions, and associated POS/settings flows. |
| Files and document management | Shared components only; no dedicated workspace module | Not started as a dedicated module | Source includes tenant file browser, collections, upload, tagging, previews, storage quota and APIs. |
| Chat and staff messaging | Shared components only; no dedicated workspace module | Not started as a dedicated module | Source includes chat hub, conversations, messages, staff chat hooks, WebSocket events and APIs. |
| Activity log and audit | No dedicated workspace module | Not started as a dedicated module | Source includes activity log, document activity and multiple domain-specific audit modules. |
| Tenant onboarding/setup wizard | No dedicated setup module | Not started | Source includes a multi-step setup wizard with business-type configuration, accounting, bank accounts, employees, warehouses, POS, commissions, notifications, documents, invitations and seed data. |
| Cross-company account management | No equivalent inside Business Suite feature yet | Not started in this feature | Source account area includes companies, profile, billing, plans, subscription, payments, wallet, usage, storage, sites, messages, notifications, team and support. Grobaltech account architecture must be reviewed before deciding what to adapt or reuse. |
| System control / platform administration | No equivalent inside Business Suite feature yet | Not started in this feature | Source includes protected system-control pages, user/tenant management, system settings, audit and platform operations. Must be reconciled with Grobaltech super-admin controls, not duplicated blindly. |

## Cross-cutting source areas still requiring detailed mapping

| Source area | Current assessment |
|---|---|
| `src/components/layout`, `ui`, `modals`, `print`, `providers` | Source has extensive reusable UI, modal, layout, print and provider behavior. Reuse/adapt only where compatible with Grobaltech's existing design system. |
| `src/hooks` (22 files) | Source hooks cover auth sync, currency/date, permissions, module access, pagination, import/export, printing, realtime, responsive behavior, warnings, staff chat, terminology, unsaved changes and WebSockets. Map each to existing Grobaltech hooks/services before porting. |
| `src/lib/auth`, `admin`, `audit`, `billing`, `validation` | Important business rules and access controls; must be mapped to existing Grobaltech auth, tenant isolation, permissions and audit facilities. |
| `src/lib/accounting`, `payroll`, `reports`, `inventory`, `dealership`, `labels`, `import-export`, `print` | Domain logic requires individual review and React-compatible adaptation; do not assume that a UI panel replaces the underlying calculations or validation. |
| `src/lib/db`, Drizzle schema, migrations, tenant context | Source database implementation is reference material only in this phase. Do not port or apply its database migrations. Later map required domain behavior to the existing Grobaltech Supabase schema and tenant model. |
| `src/app/api` (545 route handlers) | Server API behavior must be catalogued by domain and mapped to existing Grobaltech services/Edge Functions or other approved backend mechanisms in the later integration phase. Do not copy Next.js route handlers into the client. |
| WebSocket server/client and realtime events | Map source event names, channels and update behavior to the existing approved realtime architecture later. |
| E2E tests, stress tests and scripts | Use as behavioral/test references; adapt tests to the Grobaltech React environment where appropriate. |
| Landing/auth/account/system-control routes | Determine which experiences belong inside Business Suite and which must use existing Grobaltech platform-wide routes. Avoid duplicating platform features. |

## Recommended transformation order

1. Finish this source inventory and map source API/domain dependencies to the UI areas.
2. Complete the current core module parity checks, beginning with the source's POS and inventory workflows.
3. Transform missing operational modules in this order: Appointments; Work Orders/Inspections; Insurance; Vehicles/Dealership; Restaurant; Barcode/Labels; Layaways/Loyalty; Files; Chat; Activity/Audit.
4. Transform the setup wizard and business-type-specific configuration.
5. Reconcile account and system-control capabilities with existing Grobaltech platform features.
6. Complete cross-cutting hooks, validation, domain logic, printing, import/export, realtime and tests.
7. Only after React transition sign-off, plan the separate Supabase integration phase.

## Status key

- **Recreated:** source behavior and relevant edge cases verified in React.
- **Partially recreated:** a React foundation exists, but source parity is not yet demonstrated.
- **Intentionally adapted:** source behavior is mapped to a Grobaltech-native equivalent, with the reason documented.
- **Not started:** no dedicated React implementation exists yet.
- **Outstanding audit:** source files/dependencies still need detailed inspection before a reliable parity decision can be made.

**Important:** No module should be marked Recreated merely because a page, folder, or placeholder component exists. Functional parity must be checked against the original source implementation.
